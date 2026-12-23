import * as T from 'three';
import { leafTexture } from './leaves.js';
import { random } from './world.js';

// One tileable noise field, shared by the bark, cut stone, grass, clouds and water.
export function turbulence() {
  const size = 256,
    data = new Uint8Array(size * size * 4),
    rng = random(1821);
  for (let channel = 0; channel < 4; channel++) {
    const samples = new Float32Array(size * size);
    const octaves =
      channel === 3
        ? [[256, 1]]
        : [
            [4, 0.36],
            [8, 0.25],
            [16, 0.16],
            [32, 0.121],
            [64, 0.07],
            [128, 0.043],
          ];
    for (const [n, k] of octaves) {
      const v = Float32Array.from({ length: n * n }, rng);
      for (let i = 0; i < size * size; i++) {
        let x = ((i % size) * n) / size,
          z = (Math.floor(i / size) * n) / size,
          u = x | 0,
          w = z | 0;
        x -= u;
        z -= w;
        x *= x * (3 - 2 * x);
        z *= z * (3 - 2 * z);
        const a = w * n,
          b = ((w + 1) % n) * n,
          c = (u + 1) % n;
        samples[i] +=
          k * ((v[a + u] * (1 - x) + v[a + c] * x) * (1 - z) + (v[b + u] * (1 - x) + v[b + c] * x) * z);
      }
    }
    for (let i = 0; i < size * size; i++)
      data[4 * i + channel] = Math.min(255, Math.max(0, (samples[i] - 0.5) * 395 + 127));
  }
  const tex = new T.DataTexture(data, size, size, T.RGBAFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = tex.needsUpdate = true;
  return tex;
}

export function parameters() {
  return {
    wakes: { value: Array.from({ length: 3 }, () => new T.Vector4(999, 999, 0, 1)) },
    gaze: { value: new T.Vector3() },
    era: { value: 0 },
    waveTime: { value: 0 },
    sprays: { value: leafTexture() },
    skyNoise: { value: turbulence() },
    snow: { value: 0 },
    autumn: { value: 0 },
    night: { value: 0 },
    sunDir: { value: new T.Vector3() },
    sunHue: { value: new T.Color() },
    mist: { value: new T.Color() },
    wind: { value: 1 },
    overcast: { value: 0 },
  };
}

const shared = `
  uniform sampler2D skyNoise;
  uniform float waveTime, snow, autumn, night, wind,overcast;
  uniform vec3 sunDir,sunHue;
  varying vec3 landPoint;
  float shadowOfCloud(vec2 point){
    float cover=texture2D(skyNoise,point*.0032+waveTime*vec2(-.0012,.00055)).r;
    return 1.-(.20+.12*overcast)*smoothstep(.49,.79,cover)*(1.-night);
  }
`;
const landVaryings = `varying vec3 landPoint; varying float style;
    varying vec3 axis;
    varying vec3 solid;varying vec2 brush;
`;
const surfaceVaryings = `varying float style;
    varying vec3 axis;
    varying vec3 solid;varying vec2 brush;
`;
const vs = `
  #include <begin_vertex>
  brush=uv;style=surface;solid=position;axis=normal;
  vec4 worldPos=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    worldPos=instanceMatrix*worldPos;
  #endif
  landPoint=(modelMatrix*worldPos).xyz;
  if(style==5. || style==9. || style==7. || style>=10.){
    float gust=sin(landPoint.z*.55+landPoint.x*.94+waveTime*1.35)+.32*sin(waveTime*2.43+landPoint.z*2.2);
    float strength=style==7.?.055:(style>=10.?.028:.012)*clamp(position.y,0.,4.);
    transformed.x+=wind*gust*strength;
    transformed.z+=wind*.47*gust*strength;
  }
`;
const fs = `
  #include <color_fragment>
  vec3 albedo=diffuseColor.rgb;
  if(style>=11.) {
    vec2 off=vec2(mod(style-11.,2.),style<13.?1.:0.);
    vec4 mask=texture2D(sprays,(brush+off)*.5);
    if(mask.a<.41)discard;
    albedo*=mix(.72,1.53,mask.r)*(.71+.51*brush.y);
  }
  vec2 uvwall=abs(axis.x)>abs(axis.z)?solid.zy:solid.xy;
  vec2 samplePt=abs(axis.y)>.88?solid.xz:uvwall;
  vec4 grain=texture2D(skyNoise,samplePt*.066+landPoint.xz*.04);
  albedo*=.88+.19*grain.r+.065*grain.a;
  if(style==1. || style==8. || style==2.) {
    // Cut masonry and weathered overlapping tile courses.
    float roof=float(style==2.);
    vec2 p=style==2.?vec2(solid.x+solid.z,solid.y)*vec2(3.8,5.):
      uvwall*(style==1.?vec2(1.85,3.7):vec2(2.9,6.1));
    if(abs(axis.y)>.94)p=solid.xz*2.2;
    p.x+=mod(floor(p.y),2.)*.5;
    vec2 ft=fract(p);
    vec2 mortar=min(ft,1.-ft);
    float edge=min(mortar.x,mortar.y);
    float line=1.-smoothstep(.017,.055+fwidth(p.y)*.24,edge);
    float fade=1.-smoothstep(.24,1.24,fwidth(p.y));
    float shade=texture2D(skyNoise,(floor(p)+.5)/256.).a;
    float stone=.86+.28*shade-line*(style==8.?-.21:.21);
    float clay=.96+.23*(shade-.5)-.23*ft.y-.28*line+.18*sin(ft.x*3.14);
    albedo*=mix(1.,mix(stone,clay,roof),fade);
  }
  if(style==3.){
    float g=texture2D(skyNoise,samplePt*vec2(.09,.81)).b;
    albedo*=.74+.48*g;
  }
  if(style==5.||style==9.||style>=10.){
    if((style==5.||style==11.)&&albedo.g>albedo.r*.79)
      albedo=mix(albedo,vec3(albedo.g*1.75,albedo.g*.56,.019),autumn);
    if(style==10.||style==14.)albedo=mix(albedo,vec3(.57,.32,.07),autumn*.54);
    albedo*=.65+grain.g*.63+grain.a*.11;
    if(style==5.||style==9.)albedo*=.98;
    if(style>=11.&&style<=12.)albedo*=1.01;
  }
  if(style!=4.&&style!=6.){
    float ice=smoothstep(.21,.8,axis.y+grain.b*.43-.16);
    albedo=mix(albedo,vec3(.79,.885,.94),ice*snow);
  }
  diffuseColor.rgb=albedo;
`;
const finish = `
  outgoingLight*=shadowOfCloud(landPoint.xz);
  if(style>=11.){
    outgoingLight+=albedo*vec3(.086,.095,.052)*(1.-night);
    outgoingLight=mix(outgoingLight,vec3(1.,.92,.72)*albedo*.71,.22*(1.-night));
  }
  if(style==4.) {
    vec3 lit=vec3(2.4,1.1,.21)*(.62+.58*grain.g);
    outgoingLight+=vec3(.029,.057,.072)*(1.-night)+night*lit;
  }
  if(style==6.) {
    vec3 V=normalize(vViewPosition);
    vec3 H=normalize(V+mat3(viewMatrix)*sunDir);
    float spec=pow(max(dot(normal,H),0.),19.);
    outgoingLight+=.83*spec*sunHue+.073*albedo;
  }
  #include <opaque_fragment>
`;

export function modelMaterial(u) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader =
      landVaryings +
      'attribute float surface; uniform float waveTime,wind;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', vs);
    shader.fragmentShader =
      shared +
      surfaceVaryings +
      'uniform sampler2D sprays;\n' +
      shader.fragmentShader
        .replace('#include <color_fragment>', fs)
        .replace('#include <opaque_fragment>', finish);
  };
  // Let the sun pass through the holes in a bough or sheaf.
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader =
      landVaryings +
      'attribute float surface; uniform float waveTime,wind;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', vs);
    shader.fragmentShader =
      surfaceVaryings +
      'uniform sampler2D sprays;\n' +
      shader.fragmentShader.replace(
        '#include <alphatest_fragment>',
        `
        if(style>=11.) {
          vec2 off=vec2(mod(style-11.,2.),style<13.?1.:0.);
          if(texture2D(sprays,(brush+off)*.5).a<.41)discard;
        }`,
      );
  };
  material.customDepth = depth;
  return material;
}

export function turfMaterial(u, paths, mapSize) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u, { trails: { value: paths }, region: { value: mapSize } });
    shader.vertexShader =
      'varying vec3 landPoint;uniform vec3 gaze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      // Ease out distant ridges between the eye and the playable valley.
      // Both the main and reflected cameras use the same horizontal vector.
      vec2 towardEye=cameraPosition.xz-gaze.xz;
      float projection=dot(position.xz-gaze.xz,towardEye)/max(length(towardEye),1.);
      float foreground=smoothstep(1.,13.,projection)*smoothstep(83.,94.,length(position.xz));
      transformed.y=mix(transformed.y,min(transformed.y,5.),foreground);
      landPoint=transformed;`,
      );
    shader.fragmentShader =
      shared +
      'uniform sampler2D trails;uniform float region,era;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec2 xz=landPoint.xz;
      vec4 n=texture2D(skyNoise,xz*.027);
      vec4 blades=texture2D(skyNoise,xz*.143);
      vec4 detail=texture2D(skyNoise,xz*.26);
      vec3 g=diffuseColor.rgb;
      float fall=autumn*.58;
      g=mix(g,g*vec3(1.57,.92,.57),fall);
      g*=mix(vec3(1.21,1.07,.86),vec3(.56,.83,.95),smoothstep(.24,.75,n.g));
      g=mix(g,vec3(.87,.92,.95),snow*(.68+.31*n.r));
      float grain=(blades.b-.5)*.55+(blades.a-.5)*.17+(detail.a-.5)*.11;
      vec2 trailUv=.5+xz/region+(blades.rg-.5)*(era>=2.?.00059:.00195);
      vec3 track=texture2D(trails,clamp(trailUv,.001,.999)).rgb;
      float road=track.r;
      vec3 dirt=mix(vec3(.36,.184,.08),vec3(.81,.56,.263),.72*n.b+.22*blades.r+.069*road);
      if(era>0.) {
        // Weathered cobbles give way to dressed stone and pale sidewalks.
        vec2 block=xz*(era>=2.?vec2(2.42,3.47):vec2(3.33,4.16))+(n.rg-.5)*.37;
        block.x+=mod(floor(block.y),2.)*.5;
        vec2 frac=fract(block);
        vec2 edge=min(frac,1.-frac);
        float join=1.-smoothstep(.022,.109,min(edge.x,edge.y));
        float fade=1.-smoothstep(.23,1.07,fwidth(block.y));
        float variation=texture2D(skyNoise,(floor(block)+.5)/256.).a;
        vec3 paver=mix(vec3(.251,.202,.166),vec3(.534,.471,.371),n.g);
        if(era>1.)paver=mix(vec3(.167,.166,.153),vec3(.357,.313,.284),n.b);
        paver*=1.+fade*(.42*(variation-.5)-.43*join);
        paver=mix(paver,vec3(.76,.653,.483),1.-smoothstep(.69,.955,road));
        dirt=mix(dirt,paver,era>=2.?1.:.78);
      }
      dirt=mix(dirt,vec3(.62,.61,.56),snow*.67);
      g=mix(g,dirt,road);
      float caustic=abs(.5-texture2D(skyNoise,xz*.14+vec2(waveTime*.023,waveTime*.011)).b);
      if(landPoint.y<0.)g*=.85+.36*(1.-smoothstep(.006,.083,caustic));
      diffuseColor.rgb=g*(.96+grain+n.r*.12)*track.g;
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        outgoingLight*=shadowOfCloud(landPoint.xz);
        outgoingLight+=night*track.b*vec3(.36,.163,.042);
        #include <opaque_fragment>
      `,
        );
  };
  return mat;
}
