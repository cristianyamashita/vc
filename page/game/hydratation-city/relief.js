import * as T from 'three';

// Photographed relief for walls, roofs, paving and concrete. Every surface keeps
// its drawn colours, so the Low preset and a slow connection show the plain
// version. The photos are only downloaded once a preset needs them.
const folder = '../../assets/house-planner/textures/';
const power = { value: 0 };
// Windows and streets switch their own detail on together with the relief.
export { power as detail };
const photos = new Map();
let waiting = 0,
  requested = false;

// A busy machine or a weak signal can lose a download. Ask again a few times.
function download(path, done, failed, waits = [800, 3000, 9000]) {
  new T.ImageLoader().load(folder + path + '.jpg', done, undefined, () => {
    if (!waits.length) return failed?.();
    setTimeout(() => download(path, done, failed, waits.slice(1)), waits[0]);
  });
}
// The mean colour of each photo stands in until it arrives. Without it the
// sampler reads black: new tar on every road and bare soil on every lawn.
const plain = {
  'asphalt/color': '#565247',
  'asphalt/normal': '#8080ff',
  'grass/color': '#636f35',
  'dirt/color': '#7c6a53',
  'woodFloor/color': '#9b7b5f',
};
export function groundPhoto(path, repeat) {
  const c = document.createElement('canvas');
  c.width = c.height = 1;
  const ctx = c.getContext('2d');
  ctx.fillStyle = plain[path];
  ctx.fillRect(0, 0, 1, 1);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = path.endsWith('color') ? T.SRGBColorSpace : T.NoColorSpace;
  t.anisotropy = 8;
  download(path, (image) => {
    // The size changes, so the renderer has to allocate the texture again.
    t.dispose();
    t.source = new T.Source(image);
    t.needsUpdate = true;
  });
  return t;
}

// Share a photo that the roads already use.
export const lend = (path, texture) => photos.set(path, texture);

function photo(path) {
  if (!photos.has(path)) {
    const t = new T.Texture();
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = path.endsWith('color') ? T.SRGBColorSpace : T.NoColorSpace;
    t.anisotropy = 8;
    photos.set(path, t);
  }
  return photos.get(path);
}

// Mean linear colour of each photo. Dividing by it leaves the drawn hue alone.
const surfaces = {
  brick: { set: 'bricksRed', groove: 0.6, mean: [0.307, 0.227, 0.185] },
  plaster: { set: 'plaster', mean: [0.681, 0.653, 0.631] },
  concrete: { set: 'concrete', mean: [0.363, 0.315, 0.243] },
  grain: { set: 'asphalt', mean: [0.093, 0.084, 0.064] },
  tile: { set: 'roofTiles', groove: 0.75, mean: [1, 1, 1], plain: true },
};

const helpers = `
  varying vec2 vRelief;
  uniform float reliefPower,reliefMetres,reliefDepth,reliefTint,reliefStain,reliefJoint,reliefShift,reliefGroove;
  uniform vec3 reliefMean;
  uniform sampler2D reliefNormal,reliefColor,reliefWear;
  mat3 reliefFrame(vec3 eye,vec3 N,vec2 st){
    vec3 a=dFdx(eye),b=dFdy(eye);
    vec2 s=dFdx(st),t=dFdy(st);
    vec3 u=cross(b,N),v=cross(N,a);
    vec3 X=u*s.x+v*t.x,Y=u*s.y+v*t.y;
    float size=max(dot(X,X),dot(Y,Y));
    float scale=size>0.?inversesqrt(size):0.;
    return mat3(X*scale,Y*scale,N);
  }
`;

// The drawn map also acts as a height field: joints and window reveals are dark,
// sills and slabs are light. Glass and window frames stay flat.
const shade = `
  #include <normal_fragment_maps>
  if(reliefPower>0.){
    #ifdef USE_EMISSIVEMAP
      float solid=1.-min(1.,pane*5.);
    #else
      float solid=1.;
    #endif
    vec2 st=vRelief/reliefMetres+vec2(reliefShift,0.);
    vec3 bump=texture2D(reliefNormal,st).xyz*2.-1.;
    vec2 slope=bump.xy*reliefDepth;
    #ifdef USE_MAP
      const vec3 grey=vec3(.3,.55,.15);
      vec2 texel=vec2(1.4/1024.,0.);
      float level=dot(sampledDiffuseColor.rgb,grey);
      // Window frames are the darkest strokes of a facade and stay smooth too.
      solid*=smoothstep(.03,.1,level);
      slope-=reliefJoint*vec2(dot(texture2D(map,vMapUv+texel.xy).rgb,grey)-level,
        dot(texture2D(map,vMapUv+texel.yx).rgb,grey)-level);
    #endif
    float reach=1.-smoothstep(28.,95.,length(vViewPosition));
    normal=normalize(reliefFrame(-vViewPosition,normal,vRelief)*vec3(slope*reach*solid,1.));
    vec3 tint=texture2D(reliefColor,st).rgb/reliefMean;
    // Two unrelated scales keep the stains from lining up with the storeys.
    vec2 worn=mat2(.8,.6,-.6,.8)*vRelief;
    float wear=(texture2D(reliefWear,worn/9.7).g+texture2D(reliefWear,worn.yx/31.).g)/.64;
    // Grooves between bricks and tiles receive less light than their faces.
    float groove=1.-reliefGroove*smoothstep(.06,.5,1.-bump.z);
    vec3 finish=mix(vec3(1.),tint,reliefTint)*mix(1.,wear*wear,reliefStain)*groove;
    diffuseColor.rgb=min(diffuseColor.rgb*mix(vec3(1.),max(finish,vec3(.2)),solid),vec3(.96));
  }`;

// Measured across the face in metres. Free-standing parts use world space, so
// a wall made of several boxes stays continuous.
const worldSpace = `
  #include <begin_vertex>
  vec4 reliefPoint=vec4(position,1.);
  vec3 reliefSide=normal;
  #ifdef USE_INSTANCING
    reliefPoint=instanceMatrix*reliefPoint;
    reliefSide=mat3(instanceMatrix)*normal;
  #endif
  reliefPoint=modelMatrix*reliefPoint;
  reliefSide=abs(normalize(mat3(modelMatrix)*reliefSide));
  vRelief=reliefSide.y>.7?reliefPoint.xz:reliefSide.x>reliefSide.z?reliefPoint.zy:reliefPoint.xy;`;
// Four flat pitches, measured from the eaves up the slope.
const pitched = `
  #include <begin_vertex>
  #ifdef USE_INSTANCING
    vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vRelief=abs(normal.x)>abs(normal.z)
      ? vec2(position.z*span.z,(position.y+.5)*length(vec2(span.y,span.x*.345)))
      : vec2(position.x*span.x,(position.y+.5)*length(vec2(span.y,span.z*.345)));
  #endif`;

// "unit" is the size of one repeat of the drawn map in metres, and "across" its
// width when that is another.
export function relief(
  material,
  { surface, metres, depth = 1, tint = 0, stain = 0, joint = 0, shift = 0, unit, across = unit, roof, recessed },
) {
  const { set, mean, plain, groove = 0 } = surfaces[surface];
  const uniforms = {
    reliefPower: power,
    reliefMetres: { value: metres },
    reliefDepth: { value: depth },
    reliefTint: { value: plain ? 0 : tint },
    reliefStain: { value: stain },
    reliefJoint: { value: joint },
    reliefShift: { value: shift },
    reliefGroove: { value: groove },
    reliefMean: { value: new T.Vector3(...mean) },
    reliefNormal: { value: photo(set + '/normal') },
    reliefColor: { value: photo((plain ? 'concrete' : set) + '/color') },
    reliefWear: { value: photo('concrete/color') },
  };
  const compile = material.onBeforeCompile,
    key = material.customProgramCacheKey();
  const kind = (unit ? 'drawn' : roof ? 'roof' : 'world') + (recessed ? '-recessed' : '');
  // Behind a recessed window the drawn map is read at another place.
  const lit = recessed ? shade.replaceAll('vMapUv', 'wallUv').replace('pane*5.', 'max(pane,jamb)*5.') : shade;
  material.customProgramCacheKey = () => key + '::relief-' + kind;
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    if (unit) shader.uniforms.reliefSpan = { value: new T.Vector2(across, unit) };
    shader.vertexShader =
      'uniform vec2 reliefSpan; varying vec2 vRelief;\n' +
      (unit
        ? // Cladding has already fitted the map to whole bays.
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>\nvRelief=vMapUv*reliefSpan;`,
          )
        : shader.vertexShader.replace('#include <begin_vertex>', roof ? pitched : worldSpace));
    shader.fragmentShader =
      helpers + shader.fragmentShader.replace('#include <normal_fragment_maps>', lit);
  };
  return material;
}

const shared = new Map();
function coloured(kind, color, options) {
  const key = kind + color;
  if (!shared.has(key))
    shared.set(key, relief(new T.MeshStandardMaterial({ color, roughness: 0.84 }), options));
  return shared.get(key);
}
export const stucco = (color) =>
  coloured('stucco', color, { surface: 'plaster', metres: 2.3, depth: 1.5, tint: 1.3, stain: 0.28 });
export const cast = (color) =>
  coloured('cast', color, { surface: 'concrete', metres: 2.6, depth: 2, tint: 0.9, stain: 0.5 });
export const roofing = (color) =>
  coloured('roof', color, { surface: 'tile', metres: 2.5, depth: 1.3, stain: 0.3, roof: true });

// Flat hip roof with one normal per pitch, so the tiles run straight.
export function hipRoof() {
  const geo = new T.CylinderGeometry(0.22, 0.7071, 1, 4, 1, false, Math.PI / 4).toNonIndexed();
  geo.computeVertexNormals();
  return geo;
}

export function updateRelief(settings) {
  const wanted = settings.surfaceDetail ?? (settings.quality !== 'low');
  if (wanted && !requested) {
    requested = true;
    for (const [path, texture] of photos) {
      if (texture.version || texture.image) continue;
      waiting++;
      download(
        path,
        (image) => {
          texture.image = image;
          texture.needsUpdate = true;
          waiting--;
        },
        // Stay on the plain surfaces if any photo is missing.
        () => (waiting = Infinity),
      );
    }
  }
  power.value = wanted && requested && !waiting ? 1 : 0;
}
