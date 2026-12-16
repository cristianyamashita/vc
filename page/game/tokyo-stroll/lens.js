// Street camera. Preserve bright lamps until after the glow and keep the
// depth buffer sharp so that contact shadows stay under the object.
Tokyo.lens = (renderer, scene, camera, skyMap, lighting) => {
  const { T } = Tokyo;
  if (!renderer.capabilities.isWebGL2) {
    const lens = Serra.optics(renderer, scene, skyMap);
    return (weather) => lens(camera, 1, 18, weather, lighting.clock.value);
  }
  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  // Sample count varies by attachment format, especially on phones.
  const gl = renderer.getContext();
  const samplesFor = (format) => gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES);
  const depthSamples = samplesFor(gl.DEPTH_COMPONENT24);
  const samples = samplesFor(hdr ? gl.RGBA16F : gl.SRGB8_ALPHA8).find((n) => n <= 4 && depthSamples.includes(n)) || 0;
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
  const frame = new T.WebGLRenderTarget(1, 1, {
    type,
    colorSpace: hdr ? T.LinearSRGBColorSpace : T.SRGBColorSpace,
    depthTexture: new T.DepthTexture(1, 1),
    samples,
  });
  const shadow = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const halo = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, type });
  const haze = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, type });
  const uniforms = {
    ...lighting,
    photo: { value: frame.texture },
    zBuffer: { value: frame.depthTexture },
    occlusion: { value: shadow.texture },
    halo: { value: halo.texture },
    haze: { value: haze.texture },
    pixel: { value: new T.Vector2() },
    ray: { value: new T.Vector2() },
    clip: { value: new T.Vector2(camera.near, camera.far) },
    hdr: { value: hdr ? 1 : 0 },
  };
  const plane = new T.PlaneGeometry(2, 2);
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const screen = (code) => {
    const mesh = new T.Mesh(
      plane,
      new T.ShaderMaterial({
        uniforms,
        depthTest: false,
        depthWrite: false,
        vertexShader: `
        varying vec2 v;
        void main(){ v=uv;gl_Position=vec4(position.xy,0.,1.); }`,
        fragmentShader:
          `
        varying vec2 v;
        uniform vec2 pixel,ray,clip;
        uniform float night,sunset,overcast,rain,snow,clock,hdr;
        uniform sampler2D photo,zBuffer,occlusion,halo,haze;
        float depth(vec2 uv){
          float z=texture2D(zBuffer,uv).r;
          return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
        }
        float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
        vec3 point(vec2 uv){ return vec3((uv*2.-1.)*ray,-1.)*depth(uv); }
        ` + code,
      }),
    );
    mesh.frustumCulled = false;
    return mesh;
  };
  // Reconstruct a normal on the camera-facing side of a silhouette.
  // The two radii pick up both the meeting of sole and floor and the
  // larger penumbra under a parked car or a projecting balcony.
  const contacts = screen(`
    vec3 tangent(vec3 p,vec2 s) {
      vec3 a=point(v+s)-p,b=p-point(v-s);
      return abs(a.z)<abs(b.z)?a:b;
    }
    void main(){
      vec3 p=point(v);
      float z=-p.z;
      if(z>95.){gl_FragColor=vec4(0.,1.,0.,1.);return;}
      vec3 n=normalize(cross(tangent(p,vec2(pixel.x,0.)),tangent(p,vec2(0.,pixel.y))));
      float seed=noise(gl_FragCoord.xy);
      vec2 angle=vec2(cos(seed*6.283),sin(seed*6.283));
      const mat2 spin=mat2(-.73737,.67549,-.67549,-.73737);
      vec2 scale=.5/(ray*z);
      float occ=0.;
      for(int i=0;i<14;i++){
        float u=(float(i)+.45+.45*seed)/14.;
        float r=.024+u*u*.98;
        vec2 delta=angle*max(pixel*1.7,min(r*scale,vec2(.075)));
        vec3 q=point(v+delta)-p;
        float d2=dot(q,q);
        float h=dot(n,q)-.004-.00042*z;
        occ+=max(0.,h*inversesqrt(d2+.0001)-.065)*(1.-smoothstep(.015,1.64,d2));
        angle=spin*angle;
      }
      gl_FragColor=vec4(min(.79,occ*.18)*(1.-smoothstep(40.,94.,z)),log2(1.+z)/7.,0.,1.);
    }`);
  // Draw the remaining traffic beams together, after the contact pass. Its unused
  // blue channel stores light on the actual visible surface, including
  // slopes, kerbs and elevated roads, without adding lights to every mesh.
  const cones = new T.CylinderGeometry(8, 0, 26, 10).translate(0, 13, 0).rotateZ(-Math.PI / 2);
  const beams = new T.InstancedMesh(cones, new T.ShaderMaterial({
    uniforms: {
      perspective: { value: camera.projectionMatrix },
      resolution: { value: new T.Vector2() },
      zBuffer: uniforms.zBuffer, clip: uniforms.clip, ray: uniforms.ray,
      night: lighting.night, rain: lighting.rain,
    },
    side: T.BackSide, transparent: true, blending: T.AdditiveBlending,
    depthTest: false, depthWrite: false,
    vertexShader: `
      uniform mat4 perspective;
      varying vec3 lamp,axis;
      void main(){
        lamp=instanceMatrix[3].xyz;
        axis=instanceMatrix[0].xyz;
        gl_Position=perspective*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform vec2 resolution,clip,ray;
      uniform sampler2D zBuffer;
      uniform float night,rain;
      varying vec3 lamp,axis;
      void main(){
        vec2 uv=gl_FragCoord.xy/resolution;
        float z=texture2D(zBuffer,uv).r;
        float depth=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
        vec3 delta=vec3((uv*2.-1.)*ray,-1.)*depth-lamp;
        float d=dot(delta,axis);
        if(d<=0. || d>=26.)discard;
        float offAxis=length(delta-axis*d)/d;
        float beam=(1.-smoothstep(.07,.287,offAxis))*(1.-smoothstep(14.,26.,d));
        float power=(night+.21*rain)*.86/(1.+.085*d*d);
        gl_FragColor=vec4(0.,0.,beam*power,1.);
      }`,
  }), 128);
  beams.name = 'traffic headlights';
  beams.frustumCulled = false;
  beams.instanceMatrix.setUsage(T.DynamicDrawUsage);
  contacts.add(beams);
  const bodyView = new T.Matrix4(), pose = new T.Matrix4();
  function trafficLights(cars) {
    beams.count = 0;
    for (const car of cars) {
      if (beams.count + 2 > beams.instanceMatrix.count) break;
      bodyView.multiplyMatrices(camera.matrixWorldInverse, car.body.matrixWorld);
      for (const lens of car.headlamps)
        beams.setMatrixAt(beams.count++, pose.multiplyMatrices(bodyView, lens.beam));
    }
    beams.visible = beams.count > 0;
    if (beams.visible) beams.instanceMatrix.needsUpdate = true;
  }
  // Downsample first. Wide, low-energy halos don't cost a full-size blur.
  const bright = screen(`
    vec3 lightAt(vec2 xy){
      vec3 c=texture2D(photo,xy).rgb;
      float peak=max(max(c.r,c.g),c.b);
      float low=mix(.88+.18*hdr,.32,night);
      return min(c,vec3(5.))*smoothstep(low,low+.46,peak);
    }
    void main(){
      vec2 d=pixel;
      vec3 a=lightAt(v+d)+lightAt(v-d)+lightAt(v+vec2(d.x,-d.y))+lightAt(v+vec2(-d.x,d.y));
      gl_FragColor=vec4(a*.25,1.);
    }`);
  const diffusion = `
    vec3 diffuseImage(sampler2D image,vec2 r){
      vec2 b=r*vec2(1.,-1.);
      return texture2D(image,v).rgb*.2+
        (texture2D(image,v+r).rgb+texture2D(image,v-r).rgb+
         texture2D(image,v+b).rgb+texture2D(image,v-b).rgb)*.1+
        (texture2D(image,v+vec2(0.,r.y)).rgb+texture2D(image,v-vec2(0.,r.y)).rgb+
         texture2D(image,v+vec2(r.x,0.)).rgb+texture2D(image,v-vec2(r.x,0.)).rgb)*.1;
    }`;
  const spread = screen(
    diffusion +
      `
    void main(){gl_FragColor=vec4(diffuseImage(halo,pixel*5.5),1.);}`,
  );
  const composite = screen(
    diffusion +
      `
    vec2 ambient(float z){
      float total=.0001;
      vec2 sum=vec2(0.);
      float key=log2(z+1.)/7.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 tap=vec2(float(i),float(j));
        vec3 a=texture2D(occlusion,v+tap*pixel*1.93).rgb;
        float w=(1.-smoothstep(.004,.031,abs(a.g-key)))/(1.+dot(tap,tap));
        sum+=w*a.rb;
        total+=w;
      }
      return sum/total;
    }
    vec3 weather(vec3 c,float z){
      vec2 p=vec2(v.x*pixel.y/pixel.x,v.y);
      if(rain>0.){
        for(int i=0;i<4;i++){
          float n=float(i);
          vec2 q=vec2(p.x+(.1+.045*rain)*p.y,p.y+clock*(.56+.31*n)*rain);
          q*=vec2(151.-n*28.,7.-n);
          float k=noise(floor(q));
          vec2 d=abs(fract(q)-vec2(.12+.76*fract(81.18*k),.5));
          float drop=(1.-smoothstep(0.,.034+.58*fwidth(q.x),d.x))*(1.-smoothstep(.0,.11,d.y));
          float farLayer=smoothstep(0.,12.-n*3.8,z);
          c+=vec3(.24,.28,.34)*drop*step(1.06-rain*.16,k)*farLayer*(.78+.42*night);
        }
      }
      if(snow>0.){
        for(int j=0;j<5;j++){
          float n=float(j);
          vec2 grid=(p+vec2(sin(p.y*4.+clock*1.35+n)*.025+clock*.035,clock*(.12+.073*n)))*(48.-9.*n);
          float k=noise(floor(grid)+18.*n);
          vec2 center=.12+.76*vec2(fract(k*47.34),fract(k*132.37));
          float r=length(fract(grid)-center);
          float flake=(1.-smoothstep(.01,.09,r))*step(.86,k);
          c=mix(c,vec3(.93,.96,1.),flake*(.34+n*.13)*smoothstep(0.,7.-1.6*n,z));
        }
      }
      return c;
    }
    void main(){
      float z=depth(v);
      vec3 c=texture2D(photo,v).rgb;
      if(z<95.){
        vec2 surface=ambient(z);
        c+=surface.y*vec3(1.,.85,.56)*(.35+min(c*7.,vec3(1.5)))*(1.-smoothstep(70.,95.,z));
        c*=1.-surface.x*vec3(.91,.89,.84);
      }
      vec3 glow=diffuseImage(halo,pixel*4.2)*.49+diffuseImage(haze,pixel*13.)*.51;
      c+=glow*(.082+.26*night+.078*sunset+.038*overcast);
      c=weather(c,z);
      c*=1.17+.09*sunset+.09*night;
      c*=1.-.39*dot(v-.5,v-.5);
      // A soft shoulder retains warm highlights on the white shop signs.
      vec3 peak=max(c-.57,0.);
      c=min(c,vec3(.57))+peak/(1.+2.28*peak);
      c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.055);
      gl_FragColor=vec4(max(c,vec3(.00035)),1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(noise(gl_FragCoord.xy)-.5)*.005;
    }`,
  );
  function pass(mesh, output) {
    renderer.setRenderTarget(output);
    renderer.render(mesh, flat);
  }
  return (weather, distantCars) => {
    const { width: w, height: h } = renderer.domElement;
    if (frame.width !== w || frame.height !== h) {
      frame.setSize(w, h);
      shadow.setSize(Math.ceil(w * 0.65), Math.ceil(h * 0.65));
      beams.material.uniforms.resolution.value.set(shadow.width, shadow.height);
      halo.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
      haze.setSize(Math.ceil(w / 12), Math.ceil(h / 12));
      uniforms.pixel.value.set(1 / w, 1 / h);
    }
    uniforms.clip.value.set(camera.near, camera.far);
    const m = camera.projectionMatrix.elements;
    uniforms.ray.value.set(1 / m[0], 1 / m[5]);
    renderer.setRenderTarget(frame);
    renderer.render(scene, camera);
    trafficLights(distantCars);
    pass(contacts, shadow);
    pass(bright, halo);
    pass(spread, haze);
    pass(composite, null);
  };
};
