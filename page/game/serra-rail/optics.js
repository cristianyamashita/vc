// Light sources and reflections share a panorama of the room around the model.
// The distant walls are out of focus even when seen from inside the cab.
(() => {
  const T = THREE;
  const { random } = Serra;

  function workshop() {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    const rng = random(87);
    const rect = (color, x, y, w, h) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    const gradient = (y, h, colors) => {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
      return g;
    };
    rect(gradient(0, 530, ['#342922', '#594535', '#946a40', '#443220', '#88603c']), 0, 0, 2048, 1024);
    for (let i = 0; i < 48; i++) {
      const y = 420 - i * 9;
      rect(i % 6 ? '#2d150e45' : '#170c0960', 0, y, 2048, i % 6 ? 1 : 4);
    }
    for (let i = 0; i < 16; i++) {
      const x = i * 128;
      ctx.fillStyle = i % 2 ? '#3f2617' : '#57351d';
      ctx.beginPath();
      ctx.moveTo(x, 460);
      ctx.lineTo(x + 22, 460);
      ctx.lineTo(x + 176, 0);
      ctx.lineTo(x + 90, 0);
      ctx.fill();
    }
    rect(gradient(400, 170, ['#2f201d', '#a2724b', '#dfb475', '#733c21']), 0, 400, 2048, 184);
    for (let x = 0; x < 2048; x += 128) {
      const lit = ![128, 512, 640, 1024, 1536, 1920].includes(x);
      rect('#422a20', x, 384, 14, 220);
      rect('#a8713b', x + 12, 384, 3, 190);
      if (lit) {
        rect('#573425', x + 16, 414, 111, 136);
        rect(gradient(420, 112, ['#ffe29b', '#fffef9', '#fffde1', '#ffc578']), x + 22, 422, 100, 117);
        rect('#ae7241', x + 68, 422, 5, 117);
        rect('#c79555', x + 22, 462, 100, 4);
        rect('#59331c', x + 14, 540, 114, 7);
      } else {
        for (let j = 0; j < 4; j++) {
          const y = 422 + 32 * j;
          rect('#392418', x + 16, y, 112, 24);
          for (let k = 0; k < 11; k++)
            rect(
              ['#635141', '#ae7e47', '#52372b', '#392826'][Math.floor(4 * rng())],
              x + 16 + k * 10,
              y + 3 + rng() * 8,
              8,
              20
            );
          rect('#6b3b27', x + 16, y + 24, 112, 7);
        }
      }
    }
    rect('#4a2b17', 0, 388, 2048, 23);
    rect('#a16b3f', 0, 405, 2048, 4);
    rect('#6a432c', 0, 552, 2048, 16);
    rect(gradient(560, 464, ['#83582f', '#715038', '#3a3024']), 0, 560, 2048, 464);
    // A strip of reflected trees along the horizon of the coach windows.
    for (let i = 0; i < 840; i++) {
      const x = rng() * 2048,
        h = 6 + rng() * 31;
      ctx.fillStyle = ['#232c20', '#3a4931', '#1d2e29', '#41422a'][i % 4];
      ctx.beginPath();
      ctx.moveTo(x, 540 - h);
      ctx.lineTo(x - h * 0.23, 546);
      ctx.lineTo(x + h * 0.23, 546);
      ctx.fill();
    }
    rect('#36402b', 0, 539, 2048, 38);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.mapping = T.EquirectangularReflectionMapping;
    map.wrapS = T.RepeatWrapping;
    return map;
  }

  // Depth in the scene is in metres. Blur grows with the difference in
  // inverse distances, like a thin lens. Reject near samples at silhouettes.
  const vertexShader = `
    varying vec2 vUv;
    void main() { vUv=uv; gl_Position=vec4(position.xy,0.,1.); }
  `;
  const fragmentShader = `
    varying vec2 vUv;
    uniform sampler2D photo;
    uniform sampler2D depthMap;
    uniform vec2 pixel;
    uniform vec2 planes;
    uniform float focal;
    uniform float aperture;
    uniform float strength;
    uniform float rain;
    uniform float snowfall;
    uniform float clock;
    float depth(vec2 uv){
      float d=texture2D(depthMap,uv).r;
      return planes.x*planes.y / (planes.y-d*(planes.y-planes.x));
    }
    float noise(vec2 p){
      return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
    }
    void main(){
      vec2 uv=vUv;
      float d=depth(uv);
      float coc=1.-focal/d;
      float amount=smoothstep(.105,.67,abs(coc))*(coc<0.?.42:1.);
      float radius=amount*aperture;
      vec3 col=texture2D(photo,uv).rgb;
      float seed=noise(gl_FragCoord.xy);
      vec2 angle=vec2(cos(seed*6.283),sin(seed*6.283));
      const mat2 spin=mat2(-.73737,.67549,-.67549,-.73737);
      if(radius>.55){
        vec3 sum=col;
        float weight=1.;
        for(int i=0;i<28;i++){
          float r=sqrt((float(i)+.5)/28.);
          vec2 tap=uv+angle*pixel*(radius*r);
          float z=depth(tap);
          float w=smoothstep(.11,.36,abs(1.-focal/z));
          // Keep a sharp foreground train in front of the out-of-focus village.
          w=mix(1.,w,smoothstep(.03,.3,coc));
          sum+=texture2D(photo,tap).rgb*w;
          weight+=w;
          angle=spin*angle;
        }
        col=sum/weight;
      }
      // Paired taps distinguish corners from a continuous slope.
      if(d<100. && amount<.6){
        float occ=0.;
        for(int i=0;i<6;i++){
          float r=clamp((.08+float(i)*.075)*1.6/d,.001,.022);
          vec2 delta=angle*r*vec2(pixel.x/pixel.y,1.);
          float a=d-depth(uv+delta), b=d-depth(uv-delta);
          vec2 z=vec2(a,b);
          vec2 factor=smoothstep(vec2(.018),vec2(.16),z)*(1.-smoothstep(vec2(.24),vec2(1.5),z));
          occ+=(factor.x+factor.y)*smoothstep(.01,.16,a+b);
          angle=spin*angle;
        }
        col*=1.-min(occ*.063,.44)*strength;
      }
      // Soft shoulder for bright enamel and metallic highlights.
      col*=1.065;
      vec3 shoulder=max(col-.62,0.);
      col=min(col,vec3(.62))+shoulder/(1.+2.58*shoulder);
      col*=1.-.68*strength*dot(uv-.5,uv-.5);
      if(rain>0.){
        for(int i=0;i<3;i++){
          float n=float(i);
          vec2 q=vec2(uv.x+(.065+.056*(rain-1.))*uv.y,uv.y+clock*(.88+.3*n)*rain);
          q*=vec2(174.-n*41.,5.-n);
          float k=noise(floor(q));
          vec2 dist=abs(fract(q)-vec2(.12+.76*fract(81.18*k),.5));
          float drop=(1.-smoothstep(.0,.081,dist.x))*(1.-smoothstep(.0,.095,dist.y));
          col+=vec3(.21,.25,.29)*drop*step(.981-(rain-1.)*.074,k);
        }
      }
      if(snowfall>0.){
        vec2 pos=vec2(uv.x*pixel.y/pixel.x,uv.y);
        for(int layer=0;layer<4;layer++){
          float i=float(layer);
          float speed=.12+.073*i;
          vec2 grid=(pos+vec2(sin(uv.y*4.+clock*1.35+i)*.025+clock*.035,clock*speed))*(48.-10.*i);
          vec2 cell=floor(grid);
          float k=noise(cell+18.*i);
          vec2 center=.12+.76*vec2(fract(k*47.34),fract(k*132.37));
          float r=length(fract(grid)-center);
          float flake=(1.-smoothstep(.012,.089,r))*step(.86,k);
          col=mix(col,vec3(.93,.96,1.),flake*(.34+i*.16)*smoothstep(0.,6.-1.6*i,d));
        }
      }
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(seed-.5)*.009*strength;
    }
  `;
  function optics(renderer, scene) {
    const panorama = workshop();
    scene.background = panorama;
    scene.backgroundBlurriness = 0.145;
    scene.backgroundIntensity = 0.94;
    scene.environment = panorama;
    const gl2 = renderer.capabilities.isWebGL2;
    if (!gl2 && !renderer.extensions.has('WEBGL_depth_texture')) {
      return (camera) => renderer.render(scene, camera);
    }
    const target = new T.WebGLRenderTarget(1, 1, {
      samples: gl2 ? Math.min(4, renderer.capabilities.maxSamples) : 0,
      depthTexture: new T.DepthTexture(1, 1),
      colorSpace: T.SRGBColorSpace,
    });
    const uniforms = {
      photo: { value: target.texture },
      depthMap: { value: target.depthTexture },
      pixel: { value: new T.Vector2() },
      planes: { value: new T.Vector2() },
      focal: { value: 1 },
      aperture: { value: 0 },
      strength: { value: 1 },
      rain: { value: 0 },
      snowfall: { value: 0 },
      clock: { value: 0 },
    };
    const lens = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
      })
    );
    lens.frustumCulled = false;
    const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
    return (camera, view, focusDistance, weather, seconds) => {
      if (camera.isOrthographicCamera) {
        renderer.render(scene, camera);
        return;
      }
      const w = renderer.domElement.width,
        h = renderer.domElement.height;
      if (target.width !== w || target.height !== h) target.setSize(w, h);
      uniforms.pixel.value.set(1 / w, 1 / h);
      uniforms.planes.value.set(camera.near, camera.far);
      uniforms.focal.value = view === 1 ? 18 : focusDistance;
      uniforms.aperture.value = Math.min(15, h * 0.0105) * [1, 0.085, 0.64, 0.72, 0.34][view] * (camera.userData.focusScale ?? 1);
      uniforms.strength.value = view === 1 ? 0.68 : 1;
      uniforms.rain.value = weather === 'heavy' ? 2 : weather === 'rain' ? 1 : 0;
      uniforms.snowfall.value = weather === 'snowing' ? 1 : 0;
      uniforms.clock.value = seconds;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(lens, screen);
    };
  }
  Serra.optics = optics;
})();
