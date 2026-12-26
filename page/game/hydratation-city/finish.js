import * as T from 'three';

// Work in linear HDR until the last pass. Only the main view needs a
// depth texture, multisampling and a glare buffer. Mirrors stay linear.
export function finish(gpu) {
  const capable = gpu.capabilities.isWebGL2 && gpu.extensions.has('EXT_color_buffer_float');
  const resolution = new T.Vector2();
  const quadScene = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2));
  plane.frustumCulled = false;
  quadScene.add(plane);
  const uniforms = {
    frame: { value: null },
    zBuffer: { value: null },
    glare: { value: null },
    pixel: { value: new T.Vector2() },
    lens: { value: new T.Vector2() },
    clipRange: { value: new T.Vector2() },
    strength: { value: 0 },
    taps: { value: 12 },
    bloom: { value: 1 },
    gain: { value: 1 },
  };
  const pass = (fragmentShader) =>
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        `varying vec2 st;uniform sampler2D frame,zBuffer,glare;
    uniform vec2 pixel,lens,clipRange;uniform float strength,gain,bloom;uniform int taps;
    ` + fragmentShader,
    });
  const bright = pass(`
    vec3 highlight(vec2 off){
      vec3 c=texture2D(frame,st+off*pixel).rgb;
      float peak=max(max(c.r,c.g),c.b);
      return min(c,vec3(16.))*smoothstep(.65,1.65,peak);
    }
    void main(){
      vec3 c=highlight(vec2(0.));
      c+=highlight(vec2(-1.,-1.))+highlight(vec2(-1.,1.))+highlight(vec2(1.,-1.))+highlight(vec2(1.));
      gl_FragColor=vec4(.2*c,1.);
    }`);
  const combine = pass(`
    float depthAt(vec2 uv){
      float d=texture2D(zBuffer,uv).r;
      return clipRange.x/(1.-d*clipRange.y);
    }
    vec3 positionAt(vec2 uv){
      return vec3((2.*uv-1.)*lens,-1.)*depthAt(uv);
    }
    // A short-range horizon test darkens contact edges around tyres,
    // window reveals and kerbs without darkening the far skyline.
    float contact(){
      vec3 p=positionAt(st);
      if(p.z < -65.)return 1.;
      vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
      vec3 l=p-positionAt(st-x),r=positionAt(st+x)-p;
      vec3 b=p-positionAt(st-y),t=positionAt(st+y)-p;
      vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
      float sum=0.;
      float radius=clamp(.62/(-p.z*2.*lens.y),pixel.y*4.,.064);
      vec2 axis=vec2(.866,.5);
      float stride=12./float(taps);
      for(int i=0;i<20;i++){
        if(i>=taps)break;
        vec2 uv=st+axis*vec2(lens.y/lens.x,1.)*radius*(.14+.078*float(i)*stride);
        vec3 d=positionAt(uv)-p;
        float len=max(.001,length(d));
        sum+=max(0.,dot(n,d)/len-.12-.008/len)*(1.-smoothstep(.12,.91,len));
        axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
      }
      return 1.-min(.49,sum*.156*stride)*(1.-smoothstep(28.,65.,-p.z));
    }
    vec3 blur(float level){
      vec2 a=exp2(level)*pixel*1.75;
      return .25*(textureLod(glare,st+a,level).rgb+textureLod(glare,st-a,level).rgb+
        textureLod(glare,st+vec2(-a.x,a.y),level).rgb+textureLod(glare,st+vec2(a.x,-a.y),level).rgb);
    }
    vec3 film(vec3 c){
      c=max(vec3(0.),c-.005*(1.-exp(-22.*c)));
      float p=max(max(c.r,c.g),c.b);
      if(p<.61)return c;
      float v=1.-.39*.39/(p-.22);
      return mix(c*(v/p),vec3(v),1.-1./(1.+.13*(p-v)));
    }
    void main(){
      vec3 c=texture2D(frame,st).rgb;
      if(strength>0.)c*=mix(1.,contact(),strength);
      if(bloom>0.){
        vec3 halo=blur(1.)*.13+blur(2.6)*.175+blur(4.2)*.215;
        c+=bloom*halo*mix(.85,.25,smoothstep(.04,.48,dot(c,vec3(.23,.68,.09))));
      }
      vec2 d=st-.5;
      c=film(c*gain*(1.03-.29*dot(d,d)));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`);
  let target, glow;
  function release() {
    target?.dispose();
    glow?.dispose();
    target = glow = null;
    uniforms.frame.value = uniforms.glare.value = uniforms.zBuffer.value = null;
  }
  return (scene, camera, settings, res, day, still, warmup) => {
    const ultra = settings.quality === 'ultra';
    const auto = settings.quality === 'auto';
    const bloom = (settings.bloom ?? !['low', 'balanced'].includes(settings.quality)) &&
      (!auto || res >= 0.8 || !!settings.bloomPower);
    const taps = settings.contactSamples ?? (settings.shadows && res > 0.89 ? 12 : 0);
    // Switching between the canvas and a linear target recompiles the whole
    // scene. Keep the same output space as automatic resolution fluctuates.
    const active = capable && (auto || ultra || settings.quality === 'high' || bloom || settings.contactSamples > 0);
    if (!active) {
      if (target) release();
      if (warmup) for (const object of warmup) gpu.compile(object, camera, scene);
      gpu.render(scene, camera);
      return;
    }
    const { x: w, y: h } = gpu.getDrawingBufferSize(resolution);
    // A saved picture is worth the slower frame.
    const samples = still ? 2 : w * h > 3200000 ? 0 : ultra ? 4 : 2;
    if (target && (target.width !== w || target.height !== h || target.samples !== samples)) release();
    if (!target) {
      target = new T.WebGLRenderTarget(w, h, {
        type: T.HalfFloatType,
        depthTexture: new T.DepthTexture(w, h),
        samples,
      });
      glow = new T.WebGLRenderTarget(Math.ceil(w / 3), Math.ceil(h / 3), {
        type: T.HalfFloatType,
        depthBuffer: false,
        minFilter: T.LinearMipmapLinearFilter,
        generateMipmaps: true,
      });
      uniforms.frame.value = target.texture;
      uniforms.zBuffer.value = target.depthTexture;
      uniforms.glare.value = glow.texture;
      uniforms.pixel.value.set(1 / w, 1 / h);
    }
    const m = camera.projectionMatrix.elements;
    uniforms.lens.value.set(1 / m[0], 1 / m[5]);
    uniforms.clipRange.value.set(camera.near, 1 - camera.near / camera.far);
    uniforms.taps.value = taps || 12;
    uniforms.strength.value = taps ? 1 : 0;
    uniforms.gain.value = 1.12 + 0.17 * (1 - day);
    gpu.setRenderTarget(target);
    // Compile with the actual light rig and linear render target. These
    // objects stay out of the visible scene until the player reaches them.
    if (warmup) for (const object of warmup) gpu.compile(object, camera, scene);
    gpu.render(scene, camera);
    uniforms.bloom.value = bloom ? (settings.bloomPower ?? 100) / 100 : 0;
    if (bloom) {
      gpu.setRenderTarget(glow);
      plane.material = bright;
      gpu.render(quadScene, eye);
    }
    gpu.setRenderTarget(null);
    plane.material = combine;
    gpu.render(quadScene, eye);
  };
}
