// Geometry is batched by texture, with one transform per moving part.
const Mercer = (() => {
  const T = window.THREE;
  if (!T) return {};
  let seed = 1729;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const V = T.Vector3,
    PI = Math.PI;
  function createWorld(tokyo) {
    seed = tokyo ? 4021 : 1729;
    const scene = new T.Scene(),
      street = new T.Group(),
      subway = new T.Group(),
      road = new T.Group();
    scene.add(street, subway, road);
    const buildings = new T.Group(),
      stationWall = new T.Group();
    street.add(buildings);
    subway.add(stationWall);
    return { tokyo, scene, street, subway, road, buildings, stationWall, lanterns: [], cats: [] };
  }
  let cutaway = 0;
  const plan = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const lens = new T.PerspectiveCamera();
  let camera = plan;
  // Keep the miniature orthographic at a distance. Zooming towards the street
  // gradually brings the eye closer, while preserving scale at the pivot.
  function setView(focus, yaw, elevation, size, aspect, streetLens = 0) {
    const { smoothstep } = T.MathUtils;
    const strength = 1 - smoothstep(size, 6, 24);
    // Only cut away the rear walls when looking across the street or
    // platform from behind. Leave the entire block intact at a distance.
    cutaway =
      smoothstep(-Math.cos(yaw), 0.05, 0.37) *
      smoothstep(focus.z, -0.86, 0) *
      (1 - smoothstep(size, 15, 22)) *
      (1 - smoothstep(elevation, 0.57, 1.04));
    // The upward-looking street camera keeps a level sensor. Interpolate
    // inverse distance so a transition to the orthographic view stays smooth.
    const distance = 1 / T.MathUtils.lerp(strength / (size * 2.32 + 5), 1 / (size * 0.646 + 1.4), streetLens);
    const close = distance < 4000;
    camera = close ? lens : plan;
    const radius = close ? distance : 80;
    camera.position.setFromSphericalCoords(radius, PI / 2 - elevation, yaw).add(focus);
    if (streetLens && camera.position.y < 1.55) {
      // A portrait viewport widens the framing. Never sink under the road.
      elevation = Math.asin(T.MathUtils.clamp((1.55 - focus.y) / radius, -0.99, 0.99));
      camera.position.setFromSphericalCoords(radius, PI / 2 - elevation, yaw).add(focus);
    }
    // Shift the lens vertically instead of tilting the sensor at street level.
    // The endpoint and the horizon stay fixed even at grazing angles.
    const shift = (1 - smoothstep(elevation, 0.205, 0.59)) * (1 - smoothstep(size, 16, 23) * (1 - streetLens));
    const pitch = elevation * (1 - shift);
    camera.rotation.set(-pitch, yaw, 0, 'YXZ');
    camera.top = size / 2;
    camera.right = camera.top * aspect;
    camera.left = -camera.right;
    camera.bottom = -camera.top;
    if (close) {
      const depth = radius * Math.cos(elevation - pitch);
      lens.aspect = aspect;
      lens.near = Math.max(0.16, radius - 70);
      lens.far = radius + (Mercer.tokyo ? 116 : 70);
      lens.fov = T.MathUtils.radToDeg(2 * Math.atan(camera.top / depth));
      lens.updateProjectionMatrix();
      lens.projectionMatrix.elements[9] = -Math.tan(elevation - pitch) * lens.projectionMatrix.elements[5];
      lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
    } else plan.updateProjectionMatrix();
    // Extend the two sightlines beyond the base only in street-level views.
    const nearStreet = Mercer.tokyo && close && camera.position.y < 11.5 && (size < 42 || streetLens > 0.45);
    for (const [layer, axis] of [
      [2, 'z'],
      [3, 'x'],
    ]) {
      if (nearStreet && camera.position[axis] > -11) camera.layers.enable(layer);
      else camera.layers.disable(layer);
    }
    camera.updateMatrixWorld();
  }
  const maps = {},
    materials = {},
    geometry = {};
  const meshMatrix = new T.Matrix4(),
    rot = new T.Quaternion(),
    scale = new V(),
    point = new V();
  const euler = new T.Euler(),
    normalMatrix = new T.Matrix3(),
    up = new V(0, 1, 0);
  const cube = new T.BoxGeometry(),
    plane = new T.PlaneGeometry(),
    sphere = new T.SphereGeometry(1, 10, 7);
  const glow = 1,
    chrome = 2,
    glass = 3,
    leaf = 4,
    steel = 5,
    paint = 6;
  const uniforms = {
    dusk: { value: 0 },
    tokyo: { value: 0 },
    day: { value: 0 },
    wet: { value: 1 },
    sun: { value: new V(-0.6, 0.76, 0.38).normalize() },
    shadowMapTex: { value: null },
    sunVP: { value: new T.Matrix4() },
    mirror: { value: null },
    shops: { value: null },
    mirrorVP: { value: new T.Matrix4() },
    lanternDepth: { value: null },
    lanterns: { value: [] },
    lanternVP: { value: Array.from({ length: 4 }, () => new T.Matrix4()) },
    headlights: { value: Array.from({ length: 7 }, () => new T.Vector4(99, 99, 0, 0)) },
  };
  const vertexShader = `
    attribute vec4 paint;
    varying vec4 pigment;
    varying vec2 tex;
    varying vec3 pos, norm;
    void main() {
      vec4 w=modelMatrix*vec4(position,1.);
      pos=w.xyz;
      norm=mat3(modelMatrix)*normal;
      tex=uv;
      pigment=paint;
      gl_Position=projectionMatrix*viewMatrix*w;
    }`;
  // All procedural lighting and the photographic maps share display-referred RGB.
  const fragmentShader = `
    varying vec4 pigment;
    varying vec2 tex;
    varying vec3 pos,norm;
    uniform sampler2D albedo, relief, shadowMapTex, mirror;
    uniform mat4 sunVP, mirrorVP, lanternVP[4];
    uniform sampler2D lanternDepth, shops;
    uniform float tokyo,day;
    // Follow the reflected ray into the shopfront elevation, so the
    // highlights travel across a passing car instead of sticking to it.
    vec3 streetReflection(vec3 ray) {
      float distanceToWall = (pos.z+.78) / max(.035, -ray.z);
      vec2 hit=pos.xy+distanceToWall*ray.xy;
      vec2 uv=vec2(.5+hit.x/46.,hit.y/24.);
      vec3 block=texture2D(shops, clamp(uv,.003,.997),1.).rgb;
      float inside=smoothstep(0.,.06,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
      float horizon=smoothstep(-.15,.15,ray.y);
      vec3 sky=mix(vec3(.036,.031,.046),vec3(.21,.28,.395),horizon);
      sky+=vec3(.3,.28,.27)*exp(-abs(ray.y-.23)*26.);
      sky+=vec3(.27,.23,.18)*exp(-abs(ray.y-.045)*96.);
      sky=mix(sky,mix(vec3(.84,.89,.95),vec3(.26,.54,.91),smoothstep(0.,.75,ray.y)),day);
      return mix(sky,block*1.3,inside);
    }
    uniform vec3 sun, lanterns[4];
    uniform vec4 headlights[7];
    uniform float dusk,wet;
    float sq(float f){return f*f;}
    float pool(vec3 d,float r) {return sq(max(0.,1.-dot(d,d)/(r*r)));}
    float shadow(vec3 n){
      vec3 c=(sunVP*vec4(pos+n*.021,1.)).xyz*.5+.5;
      float sum=0.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
        sum+=step(c.z-.00035,texture2D(shadowMapTex,c.xy+vec2(float(i),float(j))/2048.).r);
      return sum/9.;
    }
    // The four lamps share a single shadow atlas. Each projection faces
    // the shopfront and includes the footpath directly beneath the lamp.
    float lantern(int i, vec3 n){
      vec4 q=lanternVP[i]*vec4(pos+n*.018,1.);
      vec3 c=q.xyz/q.w*.5+.5;
      if(q.w<=0.||min(c.x,c.y)<.003||max(c.x,c.y)>.997)return 1.;
      vec2 uv=(c.xy+vec2(mod(float(i),2.),floor(float(i)*.5)))*.5;
      float lit=0.;
      for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
        float z=texture2D(lanternDepth,uv+vec2(float(j),float(k))*.00083).r;
        lit+=step(c.z-.00047,z);
      }
      return .34+.66*lit/9.;
    }
    vec3 bump(vec3 n, vec3 b) {
      vec3 px=dFdx(pos), py=dFdy(pos);
      vec2 tx=dFdx(tex),ty=dFdy(tex);
      vec3 u=cross(py,n)*tx.x+cross(n,px)*ty.x;
      vec3 v=cross(py,n)*tx.y+cross(n,px)*ty.y;
      float s=inversesqrt(max(1.e-15,max(dot(u,u),dot(v,v))));
      return normalize(n*b.z+(u*b.x+v*b.y)*s);
    }
    void main(){
      #ifdef DISTANT
        vec3 fog=mix(vec3(.067,.093,.138)+dusk*vec3(.16,.067,.024),vec3(.85,.91,.98),day);
        float haze=smoothstep(4.,100.,max(-pos.z-15.,-pos.x-22.));
        vec3 lightFar=mix(vec3(.26,.29,.39)+dusk*vec3(.52,.28,.16),vec3(.78,.86,.98)+.53*max(0.,dot(normalize(norm),sun)),day);
        vec3 litFar=pigment.a>.5?pigment.rgb:pigment.rgb*lightFar;
        gl_FragColor=vec4(mix(litFar,fog,.06+haze*.82),1.);
        return;
      #endif
      if(abs(pos.x)>23. && (pos.y < 2.8 || tokyo>.5)) discard;
      if(tokyo>.5 && (pos.z < -16.01 || pos.z > 12.01)) discard;
      vec3 n=normalize(norm), base=pigment.rgb;
      vec3 view=isOrthographic ? vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]) : normalize(cameraPosition-pos);
      float mode=pigment.a;
      #ifdef MAP
        vec4 sampleColor=texture2D(albedo,tex);
        base*=sampleColor.rgb;
      #endif
      #ifdef CONTACT
        gl_FragColor=vec4(base,sampleColor.a*mode);return;
      #endif
      #ifdef NORMAL_MAP
        vec3 detail=texture2D(relief,tex).rgb*2.-1.;
        n=bump(n,vec3(detail.xy*.63,detail.z));
      #endif
      #ifdef STREET
        vec4 reflected=mirrorVP*vec4(pos,1.);
        vec2 uv=reflected.xy/reflected.w*.5+.5;
        vec2 noise=texture2D(relief,tex*.37).rg-.5;
        float grain=texture2D(albedo,tex*3.).g;
        float water=smoothstep(.305,.35,texture2D(albedo,tex*.48).g+noise.y*.11);
        // Micro-roughness stays attached to the stone as the camera orbits.
        vec2 sparkle=texture2D(relief,tex*1.7,-3.5).rg-.5;
        sparkle=clamp(sparkle*5.,-.46,.46);
        vec2 jitter=detail.xy+noise*.62+sparkle*.17;
        uv+=jitter*vec2(.012,.058)*mix(1.39,.51,water);
        vec3 reflection=texture2D(mirror,uv, -1.5).rgb;
        float fresnel=pow(1.-clamp(view.y,0.,1.),2.);
        vec3 result=base*vec3(.24,.28,.36)*(1.+dusk*1.4);
        float sunlight=1.;
        if(tokyo>.5){
          sunlight=shadow(vec3(0.,1.,0.));
          result=mix(result,vec3(base.g)*(vec3(.65,.78,.94)+sunlight*vec3(.54,.56,.54)),day);
        }
        vec3 reflectedRay=reflect(-view,normalize(vec3(jitter.x*.62,1.,jitter.y*.47)));
        for(int i=0;i<4;i++){
          vec3 source=lanterns[i];
          vec3 d=source-pos;
          float shine=pow(max(0.,dot(normalize(d),reflectedRay)),48.);
          result+=(1.-day)*vec3(.97,.68,.39)*(.098*pool(d,12.)+wet*shine*(.13+water*.16));
        }
        result+=reflection*(1.-day*.49)*(.22+.35*fresnel+.21*water)*wet*(.7+grain*.7+sparkle.x*.32);
        // Weathered paint lets the wet highlights continue over the crossings.
        vec2 p=pos.xz;
        float across=step(abs(p.x-13.62),.83)*step(3.23,p.y)*step(p.y,10.366)*step(abs(mod(p.y-3.045,.75)-.375),.19);
        float along=step(abs(p.y-1.92),.84)*step(14.62,p.x)*step(p.x,19.76)*step(abs(mod(p.x-14.47,.68)-.34),.18);
        float edge=step(abs(p.y-3.49),.04)*step(mod(p.x,2.),.62)*step(p.x,12.4);
        float line=step(abs(abs(p.y-6.8)-.12),.041)*step(p.x,12.72);
        vec3 paint=vec3(.56,.54,.52)*max(edge,max(across,along))+vec3(.55,.376,.125)*line;
        if(tokyo>.5) {
          float zebra=step(abs(p.x-6.31),1.34)*step(2.85,p.y)*step(p.y,9.74)*step(abs(mod(p.y-2.85,.77)-.385),.202);
          float edgeX=step(abs(abs(p.x-11.65)-2.77),.052)*step(p.y,2.68);
          float edgeZ=step(abs(abs(p.y-6.3)-3.33),.055)*step(p.x,8.61);
          float stopLine=step(abs(p.x-4.19),.124)*step(3.03,p.y)*step(p.y,6.25);
          float orange=step(abs(p.x-11.65),.064)*step(p.y,2.32);
          paint=(vec3(.63,.65,.66)*max(max(zebra,stopLine),max(edgeX,edgeZ))+orange*vec3(.89,.52,.115))*(.7+.3*sunlight);
        }
        result+=paint*clamp(.76+noise.y*3.+sparkle.y*.46,.24,1.)*(1.-.3*water*wet);
        for(int i=0;i<7;i++){
          vec4 car=headlights[i];
          if(day>.5)continue;
          vec2 v=pos.xz-car.xy;
          vec2 d=vec2(dot(v,car.zw),dot(v,vec2(-car.w,car.z)));
          float l=abs(abs(d.y)-.59);
          result+=vec3(.51,.47,.42)*smoothstep(0.,.7,d.x)*exp(-.29*d.x*d.x-2.*l*l);
          result+=vec3(.73,.025,.005)*exp(-2.*sq(d.x+4.3)-6.*l*l)*.55;
        }
        gl_FragColor=vec4(result,1.);return;
      #endif
      if(mode>.9 && mode<1.1){
        gl_FragColor=vec4(base,1.);return;
      }
      vec3 refl=reflect(-view,n);
      float gloss=0.;
      vec3 light,spec=vec3(0.);
      float sky=max(0.,n.y);
      float rim=pow(clamp(1.-dot(n,view),0.,1.),3.);
      if (pos.y<-.36) {
        // Cool fluorescent pools between the cast iron supports.
        vec3 d=vec3(mod(pos.x+2.75,5.5)-2.75,pos.y+1.32,pos.z-5.6);
        float ceiling=.45+.55*max(0.,dot(n,-normalize(d)));
        light=vec3(.25,.26,.31)+vec3(.81,.78,.68)*pool(d,8.7)*ceiling;
        light+=vec3(.29,.32,.36)*pool(vec3(d.x*.5,d.y,pos.z-2.3),6.)*(.65+.35*n.z);
        light+=vec3(.75,.61,.42)*pool(vec3(pos.x-21.,0.,0.),2.6);
        light*=1.-.33*smoothstep(7.5,11.,pos.z);
        gloss=.85;
        spec=vec3(.91,.86,.72)*pow(max(0.,dot(refl,normalize(vec3(0.,.87,-.48)))),10.);
        if(pos.z<1.4)light*=.79;
        if(pos.z>8.3 && mode>4.5) light+=vec3(.39,.36,.32)*(.66+.34*cos(pos.x*.85));
        if(pos.z>8.3 && mode>2.5 && mode<3.5) light+=vec3(.68,.52,.35);
        if(pos.z>8.57 && pos.z<10.47 && pos.y>-5.31 && pos.y<-3.15)
          light+=vec3(.93,.78,.59)*(.62+.35*n.y+.23*n.z);
        if(pos.y< -5.77) light=light*.84+vec3(.22,.21,.22);
      } else {
        float sunLit=shadow(n);
        vec3 moon=mix(vec3(.34,.395,.54),vec3(.99,.65,.35),dusk);
        light=vec3(.31,.35,.46)*(.82+.3*n.y)+vec3(.24,.22,.20)*dusk;
        light+=moon*max(0.,dot(n,sun))*sunLit;
        spec=moon*pow(max(0.,dot(refl,sun)),28.)*sunLit;
        float floorLight=pool(vec3(0.,pos.y-1.6,pos.z+.7),4.6)*(1.-smoothstep(11.,13.,pos.x))*smoothstep(-22.,-20.,pos.x);
        floorLight*=.55+.45*cos((pos.x+4.5)*.93);
        float neon=pool(pos-vec3(11.4,4.6,.3),4.7);
        if(tokyo>.5){
          light+=vec3(.39,.48,.59)*pool(pos-vec3(5.5,2.,-4.),5.);
          light+=vec3(.6,.25,.18)*pool(pos-vec3(-9.8,1.,0.),3.);
          light+=vec3(.24,.36,.99)*pool(pos-vec3(-2.,24.5,0.),6.);
          light+=vec3(.9,.61,.33)*pool(pos-vec3(11.65,3.65,-12.6),5.);
        }else{
          light+=vec3(.65,.438,.282)*floorLight+vec3(.86,.087,.048)*neon;
          light+=vec3(.14,.29,.19)*pool(pos-vec3(13.81,3.17,2.82),2.12);
        }
        for(int i=0;i<4;i++){
          vec3 lamp=lanterns[i];
          vec3 d=lamp-pos;
          float intensity=pool(d,8.)*(1.-smoothstep(.1,2.6,-d.y));
          if(intensity>.002)intensity*=lantern(i,n);
          light+=vec3(1.,.72,.41)*intensity*(.28+.7*max(0.,dot(n,normalize(d))));
          gloss+=intensity;
          spec+=vec3(1.,.87,.63)*pow(max(0.,dot(refl,normalize(d))),20.)*intensity*1.6;
        }
        if(day>.5){
          vec3 shade=vec3(.64,.72,.86)*(.94+.18*n.y);
          vec3 lit=vec3(.95,.85,.68)*max(0.,dot(n,sun))*sunLit;
          light=shade+lit;
          spec=vec3(.82,.78,.7)*pow(max(0.,dot(refl,sun)),36.)*sunLit;
          gloss=.15;
        }
        light*=.73+.27*smoothstep(.0,.24,pos.y+max(n.y,0.));
      }
      vec3 color=base*light;
      #ifdef CONCRETE
        if(pos.y>.10 && pos.y<.16 && n.y>.8){
          // Damped sheen on the footpath, particularly near the shop windows.
          float streak=pow(max(0.,1.-abs(refl.y-.19)),3.);
          float shop=smoothstep(-.6,.7,pos.z)*(1.-smoothstep(1.2,3.4,pos.z));
          shop*=smoothstep(-22.,-20.,pos.x)*(1.-smoothstep(11.,13.,pos.x));
          color+=vec3(.21,.13,.06)*shop*streak*wet*(.63+.37*cos(pos.x*5.65));
        }
      #endif
      #ifdef WINDOWS
        if(pos.y<-.36){
          float line=smoothstep(.91,.99,cos(4.6*pos.y+refl.y*8.));
          gl_FragColor=vec4(vec3(.09,.135,.17)+vec3(.19,.18,.15)*line,.22+.35*rim);
          return;
        }
        vec3 sceneColor = streetReflection(refl);
        float f=.29+.52*rim;
        gl_FragColor=vec4(vec3(.043,.055,.078)+sceneColor*f+spec*.36,.38+f*.38);
        return;
      #endif
      if(mode>6.5) {
        // Ribbon windows reflect the sky and nearby rooflines. At dusk
        // the fluorescent strips and blinds behind the glass become visible.
        float u=atan(refl.x,refl.z)*6.;
        float line=.03+.14*fract(sin(floor(u)*41.)*431.21);
        float skyMask=smoothstep(line-.035,line+.015,refl.y+pos.y*.043);
        vec3 skyColor=mix(vec3(.65,.79,.96),vec3(.265,.493,.76),smoothstep(-.12,.83,refl.y+.014*pos.y));
        vec3 glass=mix(vec3(.112,.21,.304)+.24*base,skyColor,skyMask);
        vec3 interior=base*(.32+.68*step(.55,base.r));
        color=mix(interior+skyColor*(rim*.22+.075)+dusk*vec3(.34,.16,.07)*skyMask,
          glass*(.57+.44*base.b)+base*.104+spec*.59,day);
      } else if(mode>5.5) {
        vec3 env=streetReflection(refl);
        color=base*(.81*light+vec3(.16,.14,.12)) + env*(.16+.45*rim)+spec*.64;
        color+=vec3(.31,.34,.47)*(.16*sky+rim*.32);
      } else if(mode>1.5 && mode<3.5){
        float streak=pow(1.-min(1.,abs(refl.y-.22)),15.);
        color+=spec*.83+vec3(.47,.52,.67)*(.09*sky+.32*rim+streak*.33);
        color+=vec3(1.,.64,.33)*gloss*pow(max(0.,-refl.z),8.)*.42;
        if(mode>2.5)color+=vec3(.055,.08,.12);
      } else if(mode>4.5){
        color+=vec3(.19,.18,.165)*(.71+.29*sin(pos.y*180.))*(.36+sky);
        color+=vec3(.15,.16,.18)*pow(max(refl.y,0.),6.)+spec*.65;
      } else if(mode>3.5) color+=base*.24;
      else color+=spec*.08;
      gl_FragColor=vec4(color,1.);
    }`;
  function material(key) {
    if (materials[key]) return materials[key];
    const map = maps[key],
      defines = {};
    if (map) defines.MAP = 1;
    if (map?.normal) defines.NORMAL_MAP = 1;
    if (key === 'concrete') defines.CONCRETE = 1;
    if (key === 'asphalt') defines.STREET = 1;
    if (key === 'distant') defines.DISTANT = 1;
    const decal = key === 'shade';
    const windowPane = key === 'tint';
    if (windowPane) defines.WINDOWS = 1;
    if (decal) defines.CONTACT = 1;
    return (materials[key] = new T.ShaderMaterial({
      uniforms: { ...uniforms, albedo: { value: map?.color || null }, relief: { value: map?.normal || null } },
      defines,
      vertexShader,
      fragmentShader,
      transparent: decal || windowPane,
      depthWrite: !(decal || windowPane),
    }));
  }

  class Batch {
    buffers = new Map();
    shape(g, x, y, z, w, h, d, col, mode = 0, key = '', rx = 0, ry = 0, rz = 0, uv = null) {
      if (!this.buffers.has(key)) this.buffers.set(key, { position: [], normal: [], uv: [], paint: [], indices: [] });
      const buf = this.buffers.get(key),
        a = g.attributes,
        base = buf.position.length / 3;
      if (rx?.isQuaternion) rot.copy(rx);
      else rot.setFromEuler(euler.set(rx, ry, rz, 'YXZ'));
      meshMatrix.compose(point.set(x, y, z), rot, scale.set(w, h, d));
      normalMatrix.getNormalMatrix(meshMatrix);
      const r = ((col >> 16) & 255) / 255,
        green = ((col >> 8) & 255) / 255,
        b = (col & 255) / 255;
      for (let i = 0; i < a.position.count; i++) {
        point.fromBufferAttribute(a.position, i).applyMatrix4(meshMatrix);
        buf.position.push(point.x, point.y, point.z);
        point.fromBufferAttribute(a.normal, i).applyNormalMatrix(normalMatrix);
        buf.normal.push(point.x, point.y, point.z);
        buf.paint.push(r, green, b, mode);
        let u = a.uv.getX(i),
          v = a.uv.getY(i);
        if (typeof uv === 'number') {
          // Project at a fixed physical scale on all six sides.
          u *= (i < 8 ? d : w) / uv;
          v *= (i >= 8 && i < 16 ? d : h) / uv;
        } else if (uv) {
          u = u * uv[2] + uv[0];
          v = v * uv[3] + uv[1];
        }
        buf.uv.push(u, v);
      }
      for (const idx of g.index.array) buf.indices.push(base + idx);
    }
    surface(cols, rows, at, col, mode = 0, key = '', reverse = false) {
      const vertices = [],
        uvs = [],
        ids = [];
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const u = i / cols,
            v = j / rows;
          vertices.push(...at(u, v, i, j));
          uvs.push(u, v);
          if (i && j) {
            const c = j * (cols + 1) + i,
              a = c - cols - 2,
              b = a + 1,
              d = c - 1;
            if (reverse) ids.push(a, c, b, a, d, c);
            else ids.push(a, b, c, a, c, d);
          }
        }
      const grid = new T.BufferGeometry();
      grid.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
      grid.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
      grid.setIndex(ids);
      grid.computeVertexNormals();
      this.shape(grid, 0, 0, 0, 1, 1, 1, col, mode, key);
    }
    tube(points, r, c, m = 0, n = 6) {
      for (let i = 1; i < points.length; i++) this.bar(points[i - 1], points[i], r, c, m, n);
    }
    box(x, y, z, w, h, d, c, m = 0, key = '', repeat = null, rx = 0, ry = 0, rz = 0) {
      this.shape(cube, x, y, z, w, h, d, c, m, key, rx, ry, rz, repeat);
    }
    face(x, y, z, w, h, key, c = 0xffffff, m = glow, rx = 0, ry = 0, uv = null) {
      this.shape(plane, x, y, z, w, h, 1, c, m, key, rx, ry, 0, uv);
    }
    ball(x, y, z, w, h, d, c, m = 0, rz = 0) {
      this.shape(sphere, x, y, z, w, h, d, c, m, '', 0, 0, rz);
    }
    cylinder(x, y, z, r, h, c, m = 0, top = 1, n = 12, rx = 0, rz = 0, key = '', uv = null) {
      const id = n + '-' + top;
      geometry[id] ??= new T.CylinderGeometry(top, 1, 1, n);
      this.shape(geometry[id], x, y, z, r, h, r, c, m, key, rx, 0, rz, uv);
    }
    bar(a, b, r, c, m = 0, n = 6) {
      const delta = new V().fromArray(b).sub(new V().fromArray(a));
      const h = delta.length();
      const q = new T.Quaternion().setFromUnitVectors(up, delta.normalize());
      this.cylinder((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, h, c, m, 1, n, q);
    }
    shade(x, y, z, w, d, a = 0.8) {
      this.face(x, y + 0.012, z, w, d, 'shade', 0x06050b, a, -PI / 2);
    }
    build(parent, x = 0, y = 0, z = 0, angle = 0) {
      const group = new T.Group();
      group.position.set(x, y, z);
      group.rotation.y = angle;
      parent.add(group);
      for (const [key, b] of this.buffers) {
        const g = new T.BufferGeometry();
        for (const attr of ['position', 'normal', 'uv', 'paint'])
          g.setAttribute(attr, new T.Float32BufferAttribute(b[attr], attr === 'uv' ? 2 : attr === 'paint' ? 4 : 3));
        g.setIndex(b.indices);
        const mesh = new T.Mesh(g, material(key));
        if (key === 'shade' || key === 'tint') mesh.layers.set(1);
        group.add(mesh);
      }
      this.buffers.clear();
      return group;
    }
  }
  function canvasMap(key, w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d'), w, h);
    const color = new T.CanvasTexture(canvas);
    color.wrapS = color.wrapT = T.RepeatWrapping;
    color.anisotropy = 4;
    maps[key] = { color };
    return key;
  }
  function label(key, text, bg, ink, font = 'bold 70px Arial', w = 512, h = 128) {
    if (maps[key]) return key;
    return canvasMap(key, w, h, (ctx) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font;
      ctx.fillText(text, w / 2, h * 0.53, w * 0.95);
    });
  }
  async function textures() {
    const loader = new T.TextureLoader();
    const load = async (url) => {
      const tex = await loader.loadAsync(url);
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.anisotropy = 4;
      return tex;
    };
    canvasMap('shade', 128, 128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'white');
      g.addColorStop(0.42, '#ffffffa0');
      g.addColorStop(1, '#ffffff00');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    });
    canvasMap('halo', 128, 128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [p, c] of [
        [0, '#fff'],
        [0.09, '#ffffffb0'],
        [0.27, '#ffffff48'],
        [0.6, '#ffffff12'],
        [1, '#ffffff00'],
      ])
        g.addColorStop(p, c);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    });
    await Promise.all(
      ['bricks', 'bricksRed', 'concrete', 'rock', 'planks', 'asphalt', 'interiors'].map(async (key) => {
        if (key === 'interiors') {
          maps[key] = { color: await load('assets/interiors.webp') };
          return;
        }
        const base = '../../assets/house-planner/textures/' + key + '/';
        const [color, normal] = await Promise.all([load(base + 'color.jpg'), load(base + 'normal.jpg')]);
        maps[key] = { color, normal };
      }),
    );
  }
  function halo(parent, x, y, z, size, color, opacity = 0.65) {
    const mat = new T.SpriteMaterial({
      map: maps.halo.color,
      color,
      opacity,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const s = new T.Sprite(mat);
    s.layers.set(1);
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    parent.add(s);
    return s;
  }
  function renderer(canvas) {
    const gpu = new T.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: 'high-performance' });
    const target = () => new T.WebGLRenderTarget(1, 1, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    const lake = target(),
      frame = target(),
      exterior = new T.WebGLRenderTarget(1, 1),
      mirrorPlan = plan.clone(),
      mirrorLens = lens.clone();
    const gaze = new V();
    for (const cam of [lens, plan, mirrorPlan, mirrorLens]) cam.layers.enable(1);
    frame.samples = gpu.capabilities.isWebGL2 ? 4 : 0;
    frame.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
    // A depth-only view of the block is reused until the sun angle changes.
    const depth = new T.WebGLRenderTarget(2048, 2048);
    const lanternDepth = new T.WebGLRenderTarget(2048, 2048);
    lanternDepth.depthTexture = new T.DepthTexture(2048, 2048, T.UnsignedIntType);
    lanternDepth.scissorTest = true;
    const lampCam = new T.PerspectiveCamera(113, 1, 0.24, 12);
    function bakeLights(scene) {
      for (let i = 0; i < 4; i++) {
        const lamp = Mercer.lanterns[i];
        lampCam.position.copy(lamp);
        if (lamp.z < 0) lampCam.lookAt(lamp.x - 3, 2.6, lamp.z);
        else lampCam.lookAt(lamp.x, 2.6, -0.9);
        lampCam.updateMatrixWorld();
        uniforms.lanternVP.value[i].multiplyMatrices(lampCam.projectionMatrix, lampCam.matrixWorldInverse);
        lanternDepth.viewport.set((i % 2) * 1024, Math.floor(i / 2) * 1024, 1024, 1024);
        lanternDepth.scissor.copy(lanternDepth.viewport);
        gpu.setRenderTarget(lanternDepth);
        gpu.render(scene, lampCam);
      }
      uniforms.lanternDepth.value = lanternDepth.depthTexture;
    }
    depth.depthTexture = new T.DepthTexture(2048, 2048, T.UnsignedIntType);
    const sunCam = new T.OrthographicCamera(-29, 29, 26, -26, 0.1, 117);
    const shadowMat = new T.MeshDepthMaterial();
    const shopFront = target();
    shopFront.setSize(1536, 800);
    const facade = new T.OrthographicCamera(-23, 23, 24, 0, 0.1, 22);
    facade.position.set(0, 0, 4);
    facade.lookAt(0, 0, 0);
    let lastDusk = -1,
      lastScene = null;
    const screen = new T.Scene(),
      fixed = new T.Camera();
    const post = new T.ShaderMaterial({
      uniforms: {
        frame: { value: frame.texture },
        exterior: { value: exterior.texture },
        exteriorMix: { value: 0 },
        depth: { value: frame.depthTexture },
        frustum: { value: new T.Vector2() },
        depthTransform: { value: new T.Vector4() },
        light: { value: 0 },
        dusk: uniforms.dusk,
        day: uniforms.day,
      },
      vertexShader: `varying vec2 tex;
        void main(){tex=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`,
      fragmentShader: `varying vec2 tex;
        uniform float light,dusk,day;
        uniform sampler2D depth;
        uniform vec2 frustum;
        uniform vec4 depthTransform;
        float distanceAt(vec2 uv){
          float z=texture2D(depth,uv).r*2.-1.;
          return (depthTransform.y-z*depthTransform.w)/(depthTransform.x-z*depthTransform.z);
        }
        // Paired depth samples cancel on a flat, tilted surface. A nearby
        // foreground edge darkens only the background within its reach.
        float contact(vec2 dir,float r,float center){
          vec2 v=dir*r/frustum/(depthTransform.w-depthTransform.z*center);
          vec2 dz=center-vec2(distanceAt(tex+v),distanceAt(tex-v));
          vec2 f=dz*inversesqrt(dz*dz+vec2(r*r));
          f*=1.-smoothstep(vec2(.55),vec2(1.6),abs(dz));
          return max(0.,f.x+f.y-.09);
        }
        uniform sampler2D frame, exterior;
        uniform float exteriorMix;
        void main(){
          vec4 s=texture2D(frame,tex);
          vec3 halo=texture2D(frame,tex,2.4).rgb;
          vec3 haze=texture2D(frame,tex,4.2).rgb;
          float center=exp(-dot(tex-.5,tex-.5)*6.);
          vec3 backdrop=mix(vec3(.032,.042,.066)+center*vec3(.083,.109,.141),
                            vec3(.74,.78,.83)+center*.2,light);
          backdrop+=vec3(.14,.055,.036)*dusk*center;
          if(day>.5){
            float h=smoothstep(.0,1.,tex.y);
            backdrop=mix(vec3(.92,.95,.98),vec3(.51,.73,.94),h);
            backdrop+=.11*exp(-3.5*length(tex-vec2(.75,.53)));
          }
          vec3 c=s.rgb;
          if(s.a>.85){
            float z=distanceAt(tex);
            float occ=contact(vec2(.92,.39),.106,z)+contact(vec2(-.39,.92),.106,z)
                     +contact(vec2(.34,.94),.246,z)+contact(vec2(-.94,.34),.246,z)
                     +contact(vec2(.8,.6),.53,z)+contact(vec2(-.6,.8),.53,z);
            c*=1.-min(.48,occ*.087);
          }
          if(exteriorMix>0.){
            vec4 wall=texture2D(exterior,tex);
            c=mix(c,wall.rgb,exteriorMix);
            s.a=mix(s.a,wall.a,exteriorMix);
          }
          c+=(1.-day*.78)*(.29*max(vec3(0.),halo-.42)+.17*haze*haze);
          c=c*1.065-vec3(.012,.01,.007)*s.a;
          c+=backdrop*(1.-s.a);
          float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.54);
          gl_FragColor=vec4(c*(.95+.05*center)+(grain-.5)*.012,1.);
        }`,
    });
    screen.add(new T.Mesh(plane, post));
    function resize(w, h) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2450000 / (w * h)));
      gpu.setPixelRatio(ratio);
      gpu.setSize(w, h, false);
      frame.setSize(Math.floor(w * ratio), Math.floor(h * ratio));
      lake.setSize(Math.ceil(w * ratio * 0.67), Math.ceil(h * ratio * 0.67));
    }
    function draw() {
      const { scene, street, subway, buildings, stationWall, road } = Mercer;
      if (lastScene !== scene) {
        lastScene = scene;
        uniforms.lanterns.value = Mercer.lanterns;
        lastDusk = -1;
        uniforms.lanternDepth.value = null;
      }
      // Always include the storefronts in the shadows and wet reflections.
      buildings.visible = stationWall.visible = true;
      gpu.setClearColor(0, 0);
      const lightMode = uniforms.day.value ? 2 : uniforms.dusk.value;
      if (lastDusk !== lightMode) {
        lastDusk = lightMode;
        if (uniforms.day.value) uniforms.sun.value.set(0.59, 0.88, 0.34).normalize();
        else uniforms.sun.value.set(-0.6, 0.76 - 0.52 * lastDusk, 0.38).normalize();
        sunCam.position.copy(uniforms.sun.value).multiplyScalar(60);
        sunCam.lookAt(0, 3, 0);
        sunCam.updateMatrixWorld();
        uniforms.sunVP.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse);
        scene.overrideMaterial = shadowMat;
        const moving = street.children.filter((g) => g.userData.moving);
        moving.forEach((g) => (g.visible = false));
        subway.visible = false;
        if (!uniforms.lanternDepth.value) bakeLights(scene);
        gpu.setRenderTarget(depth);
        gpu.render(scene, sunCam);
        scene.overrideMaterial = null;
        uniforms.shadowMapTex.value = depth.depthTexture;
        road.visible = false;
        uniforms.shops.value = null;
        gpu.setRenderTarget(shopFront);
        gpu.render(scene, facade);
        uniforms.shops.value = shopFront.texture;
        moving.forEach((g) => (g.visible = true));
        subway.visible = true;
      }
      // Reflect the eye and its up vector in y=0. No geometry below the
      // pavement participates, so a train never appears in a puddle.
      road.visible = subway.visible = false;
      const mirrorCam = camera === plan ? mirrorPlan : mirrorLens;
      mirrorCam.layers.mask = camera.layers.mask;
      mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
      mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      mirrorCam.position.copy(camera.position);
      mirrorCam.position.y *= -1;
      mirrorCam.up.set(0, -1, 0);
      camera.getWorldDirection(gaze);
      gaze.y *= -1;
      mirrorCam.lookAt(gaze.add(mirrorCam.position));
      mirrorCam.updateMatrixWorld();
      uniforms.mirrorVP.value.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse);
      gpu.setRenderTarget(lake);
      gpu.render(scene, mirrorCam);
      uniforms.mirror.value = lake.texture;
      road.visible = subway.visible = true;
      const matrix = camera.projectionMatrix.elements;
      post.uniforms.frustum.value.set(2 / matrix[0], 2 / matrix[5]);
      post.uniforms.depthTransform.value.set(matrix[10], matrix[14], matrix[11], matrix[15]);
      // Cross-fade the two views only in the transition band. Both are
      // rendered with exactly the same projection and animation time.
      const blending = cutaway > 0 && cutaway < 1;
      post.uniforms.exteriorMix.value = blending ? 1 - cutaway : 0;
      if (blending) {
        exterior.setSize(frame.width, frame.height);
        gpu.setRenderTarget(exterior);
        gpu.render(scene, camera);
      }
      buildings.visible = stationWall.visible = cutaway === 0;
      gpu.setRenderTarget(frame);
      gpu.render(scene, camera);
      // Raycasting follows the dominant layer during the transition.
      buildings.visible = stationWall.visible = cutaway < 0.5;
      post.uniforms.light.value = Number(document.documentElement.dataset.theme === 'light');
      gpu.setRenderTarget(null);
      gpu.render(screen, fixed);
    }
    canvas.addEventListener('webglcontextrestored', () => {
      lastDusk = -1;
      uniforms.lanternDepth.value = null;
    });
    return { draw, resize };
  }
  return {
    T,
    V,
    PI,
    Batch,
    material,
    glow,
    chrome,
    glass,
    leaf,
    steel,
    paint,
    createWorld,
    get camera() {
      return camera;
    },
    setView,
    uniforms,
    rand,
    pick,
    textures,
    renderer,
    halo,
    canvasMap,
    label,
    maps,
  };
})();
