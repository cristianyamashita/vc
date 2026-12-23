import * as T from 'three';
import { islands } from './islands.js';

const noise = `
float hash(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}`;

const vertex = `
varying vec3 world;
void main(){
  vec4 v = modelMatrix*vec4(position,1.);
  world = v.xyz;
  gl_Position = projectionMatrix*viewMatrix*v;
}`;

const skyShader = `
varying vec3 world;
uniform float time;
${noise}
void main(){
  vec3 ray=normalize(world-cameraPosition);
  float y=max(0.,ray.y);
  vec3 c=mix(vec3(.69,.925,1.),vec3(.004,.302,.95),1.-exp(-13.*y));
  float sun=max(0.,dot(ray,normalize(vec3(-.67,.32,-1.))));
  c+=vec3(1.,.9,.67)*(.2*pow(sun,6.)+.66*pow(sun,48.)+1.3*pow(sun,460.));
  vec2 p=ray.xz/(y+.038)*vec2(.95,.96)+vec2(time*.012,0.);
  float n=.57*noise(p)+.26*noise(p*2.26)+.12*noise(p*5.)+.05*noise(p*9.);
  float cloud=smoothstep(.55,.69,n)*smoothstep(.028,.14,y);
  c=mix(c,mix(vec3(.77,.922,1.),vec3(1.3,1.24,1.1),smoothstep(.57,.78,n)),cloud);
  c=mix(vec3(.018,.54,.64),c,smoothstep(-.1,0.,ray.y));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;

const seaShader = `
varying vec3 world;
uniform float time;
uniform sampler2D mirror;
uniform vec2 size;
uniform vec3 waves[8];
uniform vec3 platforms[3];
${noise}
float swell(vec2 p) {
  float a = time*.72;
  return .48*noise(p*vec2(1.4,3.2)+a)+.32*noise(p*vec2(2.7,6.5)-a*1.3)+.20*noise(p*vec2(5.,10.)+a*2.);
}
float caustic(vec2 p) {
  vec3 q = vec3(p*.83, time*.27);
  mat3 spin = mat3(-2.,-1.,2.,3.,-2.,1.,1.,2.,2.);
  vec3 a = spin*q;
  vec3 b = spin*a*.39;
  vec3 c = spin*b*.42;
  float d=min(min(length(.5-fract(a)),length(.5-fract(b))),length(.5-fract(c)));
  return pow(min(1.,d*1.85),6.);
}
void main() {
  vec2 p=world.xz;
  vec3 v=normalize(cameraPosition-world);
  float depth=length(world-cameraPosition);
  float h=swell(p);
  vec2 slope=vec2(h-swell(p+vec2(.026,0.)),h-swell(p+vec2(0.,.026)));
  float foam=0.;
  for (int i=0;i<8;i++){
    float t=time-waves[i].z;
    if(t<1.9){
      vec2 d=p-waves[i].xy;
      float dist=length(d);
      float r=dist-t*2.7;
      float ring=(1.-smoothstep(0.,.76,abs(r)))*(1.-smoothstep(.1,1.9,t));
      slope+=.23*ring*d/(.01+dist)*cos(15.*r);
      foam+=ring*smoothstep(.4,.9,sin(15.*r+h));
    }
  }
  float shade=0.;
  for(int i=0;i<3;i++){
    vec3 base=platforms[i];
    vec2 d=abs(p-base.xy)-vec2(base.z,1.35);
    float edge=length(max(d,0.))+min(max(d.x,d.y),0.);
    shade+=1.-smoothstep(-.8,1.38,edge);
    foam+=.73*(1.-smoothstep(.04,.33,abs(edge-h*.24)))*h;
  }
  vec3 normal=normalize(vec3(slope.x*1.36,1.,slope.y*.58));
  vec3 underwater=refract(-v,normal,.751);
  vec2 bed=p-underwater.xz*(2.1/underwater.y);
  float sunbeams=caustic(bed+sin(bed.yx+time*.65)*.17);
  vec3 water=mix(vec3(.001,.69,.62),vec3(.001,.31,.635),smoothstep(10.,32.,depth+h*4.));
  water+=vec3(.29,.47,.42)*sunbeams*smoothstep(.17,.61,v.y);
  water+=vec3(.036,.086,.066)*(h-.5)*2.;
  water*=1.-shade*.65;
  vec2 uv=gl_FragCoord.xy/size;
  uv.y=1.-uv.y;
  uv+=slope*vec2(.24,.28)+vec2(0.,(h-.5)*.039);
  vec3 refl=texture2D(mirror,clamp(uv,.002,.998)).rgb;
  float fresnel=pow(1.-clamp(dot(v,normal),0.,1.),3.);
  vec3 c=mix(water,refl,.23+.38*fresnel);
  float glint=dot(reflect(-v,normal),normalize(vec3(-.44,.42,-.84)));
  c+=vec3(1.,.96,.72)*(pow(max(glint,0.),145.)*.23+smoothstep(.994,.999,glint)*1.22);
  c+=smoothstep(.82,.9,h)*.62;
  c=mix(c,vec3(.85,1.,1.),min(1.,foam));
  c=mix(c,vec3(.56,.86,1.),smoothstep(48.,189.,depth));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;

const glassVertex = `
#include <common>
#include <shadowmap_pars_vertex>
varying vec3 world, pos, norm; varying mat3 rotation;
void main(){
  vec4 v=modelMatrix*vec4(position,1.);
  world=v.xyz;
  pos=position;
  rotation=mat3(modelMatrix); norm=rotation*normal;
  vec4 worldPosition=v;
  vec3 transformedNormal=normalMatrix*normal;
  #include <shadowmap_vertex>
  gl_Position=projectionMatrix*viewMatrix*v;
}`;

// Trace the refracted ray to the back wall of this block. Absorption varies
// with the distance in glass. Bevels pick up a wide slice of the scenery.
const glassShader = `
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
uniform bool receiveShadow;
#include <shadowmask_pars_fragment>
varying vec3 world,pos,norm; varying mat3 rotation;
uniform sampler2D background;
uniform samplerCube probe;
uniform vec3 halfSize, tint;
uniform vec2 size;
uniform bool reflectPass;
void main() {
  vec3 v=normalize(cameraPosition-world);
  vec3 n=normalize(norm);
  vec3 r=reflect(-v,n);
  vec3 reflected=textureCube(probe,r).rgb;
  vec3 t=refract(-v,n,.66);
  vec3 local=t*rotation;
  vec3 depths=(halfSize-sign(local)*pos)/max(abs(local),vec3(.0001));
  float dist=min(depths.x,min(depths.y,depths.z));
  vec3 farSide=halfSize-abs(pos+dist*local);
  vec3 edge=halfSize-abs(pos);
  float e=min(max(edge.x,edge.y),min(max(edge.y,edge.z),max(edge.z,edge.x)));
  float f=min(max(farSide.x,farSide.y),min(max(farSide.y,farSide.z),max(farSide.z,farSide.x)));
  float fresnel=pow(1.-max(0.,dot(n,v)),3.);
  vec2 shift=(viewMatrix*vec4(t+v,0.)).xy;
  vec2 uv=clamp(gl_FragCoord.xy/size+shift*.27*dist,.002,.998);
  vec3 behind=reflectPass ? textureCube(probe,t).rgb : texture2D(background,uv).rgb;
  vec3 transmitted=behind*exp(-1.26*(1.-tint)*dist);
  vec3 c=transmitted*.76+tint*(.29+.18*n.y);
  c*=.74+.21*smoothstep(.0,.15,e)+.15*n.y;
  c+=tint*(.48*exp(-13.*f)+.14*exp(-7.*e));
  c*=.68+.32*getShadowMask();
  c=mix(c,reflected,.069+.81*fresnel);
  float key=max(0.,dot(r,normalize(vec3(-.63,.8,.53))));
  float rim=max(0.,dot(r,normalize(vec3(.87,.45,-.45))));
  c+=vec3(1.,.98,.92)*(pow(key,44.)*2.7+pow(rim,90.)*1.5);
  float bevel=1.-smoothstep(.025,.065,e);
  float band=smoothstep(.35,.41,fract((world.x+world.y*.73)*.26))*(1.-smoothstep(.49,.5,fract((world.x+world.y*.73)*.26)));
  c+=vec3(.15,.25,.31)*bevel*(.48+n.y-n.x*.5)+vec3(.051,.068,.091)*band;
  c+=vec3(.99,1.,1.)*(1.-smoothstep(.0,.017,abs(e-.061)))*(.46+.29*n.y);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;

export function lagoon(scene, renderer, camera) {
  scene.fog = new T.FogExp2(0xb3e6ff, 0.009);
  const time = { value: 0 };
  const sky = new T.Mesh(
    new T.SphereGeometry(270, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { time },
      vertexShader: vertex,
      fragmentShader: skyShader,
    }),
  );
  sky.renderOrder = -10;
  const sun = new T.DirectionalLight(0xfff2d7, 2.3);
  sun.position.set(-9, 14, 7);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 35 });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.015;
  sun.shadow.bias = -0.0002;
  scene.add(sky, sun, new T.HemisphereLight(0xfff9f3, 0x94ceef, 1.65));
  const animate = islands(scene);
  const rt = new T.WebGLCubeRenderTarget(256);
  const cube = new T.CubeCamera(0.1, 340, rt);
  cube.position.y = 3;
  cube.update(renderer, scene);
  scene.environment = rt.texture;
  scene.environmentIntensity = 0.44;

  const mirror = new T.WebGLRenderTarget(1, 1);
  const background = new T.WebGLRenderTarget(1, 1);
  const reflected = camera.clone();
  const waves = Array.from({ length: 8 }, () => new T.Vector3(0, 0, -10));
  const platforms = Array.from({ length: 3 }, () => new T.Vector3());
  let nextWave = 0;
  const uniforms = {
    size: { value: new T.Vector2() },
    probe: { value: rt.texture },
    reflectPass: { value: false },
    background: { value: background.texture },
  };
  const sea = new T.Mesh(
    new T.PlaneGeometry(450, 450),
    new T.ShaderMaterial({
      uniforms: {
        time,
        size: uniforms.size,
        waves: { value: waves },
        platforms: { value: platforms },
        mirror: { value: mirror.texture },
      },
      vertexShader: vertex,
      fragmentShader: seaShader,
    }),
  );
  sea.rotation.x = -Math.PI / 2;
  scene.add(sea);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  function glass(p, color) {
    return new T.ShaderMaterial({
      lights: true,
      uniforms: {
        ...T.UniformsUtils.clone(T.UniformsLib.lights),
        ...uniforms,
        halfSize: { value: new T.Vector3(p.w, p.h, p.d).multiplyScalar(0.5) },
        tint: { value: new T.Color(color) },
      },
      vertexShader: glassVertex,
      fragmentShader: glassShader,
    });
  }
  function reset(level) {
    waves.forEach((w) => (w.z = -10));
    const bases = level.parts.filter((p) => p.kind === 'raft');
    platforms.forEach((v, i) => (bases[i] ? v.set(bases[i].x, 0, bases[i].w / 2) : v.set(300, 300, 0)));
  }
  function splash(p) {
    waves[nextWave].set(p.x, p.z, time.value);
    nextWave = (nextWave + 1) % waves.length;
  }
  function draw(t, target, panes, preview) {
    time.value = t;
    animate(t);
    const size = renderer.getDrawingBufferSize(uniforms.size.value);
    const w = Math.ceil(size.x * 0.5),
      h = Math.ceil(size.y * 0.5);
    mirror.setSize(w, h);
    background.setSize(w, h);
    reflected.copy(camera);
    reflected.position.y *= -1;
    reflected.lookAt(target.x, -target.y, target.z);
    // A planar reflection, then the view behind the glass. Neither pass
    // samples the target currently being written.
    renderer.shadowMap.needsUpdate = true;
    preview.visible = false;
    sea.visible = false;
    uniforms.reflectPass.value = true;
    renderer.setRenderTarget(mirror);
    renderer.render(scene, reflected);
    sea.visible = true;
    uniforms.reflectPass.value = false;
    panes.visible = false;
    size.set(w, h);
    renderer.setRenderTarget(background);
    renderer.render(scene, camera);
    preview.visible = true;
    panes.visible = true;
    renderer.getDrawingBufferSize(size);
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }
  return { draw, glass, splash, reset };
}
