// A height field of the actual blocks. Looking up the roofs along a
// reflected ray gives the glass a local skyline without six camera passes.
Tokyo.cityMaterials = (uniforms, reflection, mirrorVP) => {
  const { T, houses } = Tokyo;
  const canvas = document.createElement('canvas');
  const size = 2048;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { alpha: false });
  const span = 2 * Math.max(-district.west, district.east, -district.north, district.south);
  const scale = size / span;
  ctx.setTransform(scale, 0, 0, scale, size / 2, size / 2);
  for (const h of houses) {
    ctx.fillStyle = 'rgb(' + Math.min(255, Math.round(h.h * 2)) + ',255,' + ((h.id * 73) % 256) + ')';
    ctx.beginPath();
    for (const p of h.ring) ctx.lineTo(p.x, p.z);
    ctx.fill();
  }
  const heightMap = new T.CanvasTexture(canvas);
  heightMap.flipY = false;
  uniforms.blocks = { value: heightMap };
  const city = `
    uniform sampler2D blocks;
    vec2 blockUV(vec2 pos){return .5+pos/${span.toFixed(1)};}
    vec3 skyline(vec3 origin,vec3 r,vec3 sky,float dark){
      vec3 hit=vec3(0.);
      vec3 q=origin;
      for(int i=0;i<10;i++){
        float t=float(i);
        q=origin+r*(2.2+t*(1.5+.51*t));
        vec3 h=texture2D(blocks,blockUV(q.xz),-6.).rgb;
        if(q.y<0.)return mix(vec3(.095,.1,.108),vec3(.012,.02,.03),dark);
        if(h.r*127.5>q.y && h.g>.48){hit=h;break;}
      }
      if(hit.g==0.)return sky;
      vec2 bay=vec2((q.x+q.z)*.345,q.y*.31);
      float light=fract(sin(dot(floor(bay),vec2(92.3,47.1)))*425.12);
      vec2 f=abs(fract(bay)-.5);
      float glass=1.-smoothstep(.25,.36,max(f.x,f.y));
      vec3 face=mix(vec3(.17,.205,.258),vec3(.47,.39,.29),hit.b);
      face=mix(face,sky*.46,glass);
      return mix(face,vec3(.027,.038,.064)+glass*step(.61,light)*vec3(.85,.55,.26),dark);
    }
  `;
  function tex(folder, normal = false) {
    const map = new T.TextureLoader().load(
      '../../assets/house-planner/textures/' + folder + '/' + (normal ? 'normal' : 'color') + '.jpg',
    );
    if (!normal) map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 6;
    return map;
  }
  function finish(kind, strength) {
    const road = kind === 'asphalt',
      paving = kind === 'paving';
    const map = tex(kind),
      normalMap = tex(kind, true);
    if (road) {
      map.repeat.set(587, 587);
      normalMap.repeat.copy(map.repeat);
    }
    const mat = new T.MeshPhongMaterial({
      map,
      normalMap,
      normalScale: new T.Vector2(strength, strength),
      specular: 0x181c21,
      shininess: 14,
      side: road ? T.FrontSide : T.DoubleSide,
    });
    mat.customProgramCacheKey = () => kind;
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms, {
        mirrorVP: { value: mirrorVP },
        reflections: { value: reflection.texture },
      });
      s.vertexShader =
        'varying vec3 streetPoint;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nstreetPoint=(modelMatrix*vec4(position,1.)).xyz;',
        );
      s.fragmentShader =
        `
        varying vec3 streetPoint;
        uniform float rain,night,clock;
        uniform sampler2D reflections,blocks;
        uniform mat4 mirrorVP;
        float randomCell(vec2 p){return fract(sin(dot(p,vec2(24.62,43.42)))*716.23);}
        // Independent travelling rings on two offset grids of raindrops.
        vec2 impact(vec2 p,float t){
          vec2 cell=floor(p);
          float seed=randomCell(cell);
          vec2 d=fract(p)-.5+.27*(vec2(fract(seed*35.2),fract(seed*72.7))-.5);
          float age=fract(t+seed);
          float ring=length(d)-.34*age;
          return d*sin(92.*ring)*exp(-abs(ring)*31.)*(1.-age)*step(.51,seed);
        }
      ` +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
          #include <color_fragment>
          vec2 ground=streetPoint.xz;
          vec3 viewDir=normalize(cameraPosition-streetPoint);
          float dist=length(streetPoint-cameraPosition);
          float upAngle=abs(viewDir.y);
          float textureDetail=1.-smoothstep(18.,57.,dist);
          float closeUp=smoothstep(.035,.24,upAngle)*textureDetail;
          float dust=texture2D(map,ground*.039+vec2(.4,.1)).r;
          float grain=texture2D(map,ground*.83).r;
          ${
            road
              ? `
            // The shared asphalt scan is brown, with a median linear luminance
            // of .084. Keep its aggregate and patches on a neutral grey base.
            // Direct sun, shadows and lamps still shade the same road surface.
            float aggregate=dot(sampledDiffuseColor.rgb,vec3(.2126,.7152,.0722));
            float variation=(aggregate-.084)*2.1+(dust-.093)*.72+(grain-.093)*1.13;
            float grey=clamp(.274+variation,.105,.43);
            diffuseColor.rgb=diffuse*grey*vec3(.88,.985,1.13);
          `
              : paving
                ? `
            // Temper the dark blocks in the source stone, keep the joints.
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.345,.321,.292)*diffuse, .33);
            diffuseColor.rgb*=.73+.67*grain;
          `
                : `
            vec2 slab=mat2(.99734,-.0729,.0729,.99734)*ground/1.25;
            vec2 seam=.5-abs(fract(slab)-.5);
            float line=min(seam.x,seam.y);
            float joint=1.-smoothstep(.002,.008+fwidth(slab.x)*.35,line);
            float patina=randomCell(floor(slab));
            diffuseColor.rgb*=.69+.19*patina+.52*grain;
            diffuseColor.rgb*=1.-.42*joint*closeUp;
          `
          }
          vec2 parcel=.5+ground/${span.toFixed(1)};
          // Mip levels approximate the area of sky blocked by nearby walls.
          float shelter=texture2D(blocks,parcel,1.).g;
          float canyon=texture2D(blocks,parcel,3.).g;
          diffuseColor.rgb*=1.-.39*shelter-.21*canyon;
        `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
          if(rain>0. && dist<120.){
            vec4 proj=mirrorVP*vec4(streetPoint.x,-streetPoint.y,streetPoint.z,1.);
            vec2 uv=proj.xy/proj.w*.5+.5;
            vec2 bump=texture2D(normalMap,vNormalMapUv).rg-.5;
            float pool=smoothstep(${road ? '.095,.172' : '.24,.44'},dust*.68+grain*.32);
            vec2 drops=vec2(0.);
            if(dist<18.)drops=(impact(ground*2.21,clock*2.1)+impact(ground*2.94+.4,clock*1.75))*(1.-smoothstep(8.,18.,dist));
            vec2 wobble=bump*(1.-.73*pool)+drops*.93;
            uv+=wobble*vec2(.052,.156)*textureDetail;
            vec2 spread=vec2(.002,.006)*(1.-pool*.7);
            vec3 ref=texture2D(reflections,uv).rgb*.4;
            ref+=(texture2D(reflections,uv-spread).rgb+texture2D(reflections,uv+spread).rgb)*.3;
            float fresnel=pow(1.-upAngle,2.);
            float weight=(.104+.31*pool+.45*fresnel)*rain*(1.-smoothstep(62.,120.,dist));
            outgoingLight=mix(outgoingLight,ref,weight*${road ? '.93' : paving ? '.57' : '.72'});
            outgoingLight+=vec3(.32,.39,.46)*length(drops)*rain;
          }
          #include <opaque_fragment>
        `,
          );
    };
    return mat;
  }
  const asphalt = finish('asphalt', 0.48),
    pavement = finish('paving', 0.64),
    concrete = finish('concrete', 0.54);
  function weather(wet, night) {
    for (const m of [asphalt, pavement, concrete]) {
      m.specular.set(0x15181a).lerp(new T.Color(0x575d64), wet);
      m.shininess = 13 + wet * 49;
    }
    pavement.color.set(wet ? 0x788498 : 0xe1d8c9);
    concrete.color.set(wet ? 0x575e69 : 0xc1c4c4);
    asphalt.color.setScalar((1 - wet * 0.54) * (1 - night * 0.34));
  }
  return { asphalt, pavement, concrete, weather, city, tex };
};

// Keep the paint, bare metal and running lights in one vehicle draw call.
Tokyo.coachwork = (lighting, paint, tinted, cloth) => {
  for (const mat of [paint, tinted, cloth]) {
    const glass = mat === tinted,
      fabric = mat === cloth;
    mat.customProgramCacheKey = () => (glass ? 'glass' : fabric ? 'fabric' : 'paint');
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, lighting.uniforms);
      s.vertexShader =
        'attribute float finish; varying float surface; varying vec3 worldPoint,localPoint,panelSide;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          worldPoint=(modelMatrix*vec4(position,1.)).xyz;
          localPoint=position;
          panelSide=modelMatrix[2].xyz;
          surface=finish;
        `,
        );
      s.fragmentShader =
        `
        varying float surface;
        varying vec3 worldPoint,localPoint,panelSide;
        uniform vec3 horizon,zenith;
        uniform float night,rain;
        ${
          fabric
            ? ''
            : lighting.surfaces.city +
              `
        // Detail in object space stays on the panel while the reflection moves.
        float flake(vec2 q){
          vec3 p=fract(q.xyx*vec3(.1031,.1137,.0917));
          p+=dot(p,p.yzx+33.33);
          return fract((p.x+p.y)*p.z);
        }
        vec3 clearcoat(vec3 R,vec3 sky) {
          vec3 env=skyline(worldPoint,R,sky,night);
          vec3 street=worldPoint+R*10.;
          vec2 bay=vec2((street.x+street.z)*.376,street.y*.34);
          vec2 cell=abs(fract(bay)-.5);
          float panes=1.-smoothstep(.34,.43,max(cell.x,cell.y));
          float frame=smoothstep(.45,.49,cell.x);
          float block=flake(floor(bay*vec2(.19,.3)));
          float windows=1.-smoothstep(.28,.64,R.y);
          env*=mix(1.,.38+block*.83-.27*panes+frame*.48,windows);
          float strip=exp(-abs(R.y-.058)*52.)+.54*exp(-abs(R.y-.24)*73.);
          env+=strip*mix(vec3(.29,.34,.42),vec3(.07,.057,.04),night);
          env*=mix(.38,.84,smoothstep(-.6,-.05,R.y))+.16*smoothstep(-.05,.04,R.y);
          return env;
        }
        `
        }
      ` +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec3 V=normalize(cameraPosition-worldPoint);
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        float rim=pow(max(0.,1.-abs(dot(N,V))),3.);
        ${
          fabric
            ? `
          // Sky bounce and a soft grazing highlight on coats and backpacks.
          float folds=1.-.055*rim;
          outgoingLight=outgoingLight*folds+diffuseColor.rgb*vec3(.15,.19,.25)*(.32+.68*night);
          outgoingLight+=vec3(.068,.089,.116)*rim*(1.+rain*.38)*(.65+.35*N.y);
        `
            : `
          bool metal=abs(surface-2.)<.1;
          if(${glass ? 'true' : 'metal || surface>5.9'}){
            vec2 uv=vec2(localPoint.x+localPoint.z,localPoint.y+localPoint.z*.23);
            // Bonnet creases taper towards the grille. Use the panel's own
            // axes for the highlights and for beads of water on top.
            float bonnet=step(5.9,surface)*smoothstep(1.,1.14,localPoint.x)
              *(1.-smoothstep(2.,2.22,localPoint.x))*smoothstep(.65,.9,N.y);
            float crease=abs(localPoint.z)-(.48-.15*(localPoint.x-1.));
            float fold=bonnet*exp(-abs(crease)*39.);
            N=normalize(N+panelSide*sign(localPoint.z)*fold*.13*clamp(crease*156.,-1.,1.));
            if(bonnet>.01)uv=localPoint.xz;
            float micro=flake(floor(uv*768.))-.5;
            float closeUp=1.-smoothstep(3.5,12.,length(cameraPosition-worldPoint));
            float drop=0.;
            if(rain>0. && closeUp>.0) {
              vec2 grid=uv*126.;
              vec2 d=fract(grid)-.5;
              drop=(1.-smoothstep(.06,.25,length(d)))*step(.8,flake(floor(grid)))*rain*closeUp;
              N=normalize(N+drop*vec3(d.x,d.y,-d.x)*2.3);
            }
            // Slight crown in the stamped panels, between the folds at the sills.
            float crown=${glass ? '.013*(localPoint.y-1.2)' : '(.042*sin(13.*localPoint.y)+.009*sin(3.1*localPoint.x))*(metal ? .15 : 1.)'};
            N=normalize(N+vec3(0.,crown*(1.-abs(N.y))+micro*closeUp*.004,0.));
            vec3 R=reflect(-V,N);
            vec3 sky=mix(horizon,zenith,smoothstep(.02,.77,R.y));
            vec3 env=clearcoat(R,sky);
            env=mix(env,sky,.36*bonnet);
            float fresnel=${glass ? '.29+rim*.52' : 'metal ? .63+rim*.27 : .092+rim*.33'};
            fresnel*=smoothstep(.056,.49,localPoint.y+.29*float(metal));
            outgoingLight=outgoingLight*(1.-fresnel*.73)+env*fresnel*(1.+rain*.4+micro*.21*closeUp);
            outgoingLight*=1.+fold*clamp(crease*130.,-.13,.12);
            outgoingLight+=drop*vec3(.105,.137,.16);
            ${
              glass
                ? `
              diffuseColor.a=.47+.36*rim+.08*rain;
              outgoingLight*=vec3(.67,.86,1.);
            `
                : `
              float dust=(1.-smoothstep(.15,.61,localPoint.y))*(.55+micro*.42*closeUp);
              if(!metal)outgoingLight=mix(outgoingLight,vec3(.102,.084,.071),dust*.19*(1.-rain)*(1.-night));
            `
            }
          }
          if(abs(surface-1.)<.1){
            bool tail=diffuseColor.g<.15;
            outgoingLight=diffuseColor.rgb*((tail ? .36 : .68)+night*(tail ? 1.24 : 2.83)+rain*.52);
          }
        `
        }
        #include <opaque_fragment>
      `,
        );
    };
  }
};

// Shadows at the base of fixed objects complement the depth pass. They
// survive grazing camera angles where the occluder is out of frame.
Tokyo.streetFinish = (light) => {
  const { vec, T, offset } = Tokyo;
  const shadeMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      attribute vec4 contact;
      varying vec4 local;
      void main(){
        local=contact;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec4 local;
      void main(){
        float r=mix(length(local.xy),max(abs(local.x),abs(local.y)),local.z);
        float falloff=1.-smoothstep(.04,1.,r);
        gl_FragColor=vec4(.006,.008,.014,falloff*local.w);
        #include <colorspace_fragment>
      }`,
  });
  function contact(b, p, width, depth, opacity, angle = 0, sharp = 0) {
    const v = (u, w) => {
      const a = offset(p, angle, depth * w, width * u);
      (b.contact ??= []).push(u, w, sharp, opacity);
      return vec(a.x, 0.151, a.z);
    };
    b.quad(v(-1, -1), v(1, -1), v(1, 1), v(-1, 1), 0xffffff);
  }
  function finish(group, b) {
    if (!b.contact) return;
    const m = b.mesh(shadeMat);
    m.geometry.setAttribute('contact', new T.Float32BufferAttribute(b.contact, 4));
    m.castShadow = m.receiveShadow = false;
    group.add(m);
  }
  // World-aligned aggregate, road paint wear and snow on horizontal faces.
  const detail = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  detail.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, light.uniforms, { aggregate: { value: light.concrete.map } });
    s.vertexShader =
      'varying vec3 point,faceDir;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          point=(instanceMatrix*vec4(position,1.)).xyz;
          faceDir=normalize(mat3(instanceMatrix)*normal);
        #else
          point=position;
          faceDir=normal;
        #endif`,
      );
    s.fragmentShader =
      'varying vec3 point,faceDir;uniform sampler2D aggregate;uniform float snow,rain;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        vec2 tex=point.xz+point.y*vec2(.4,.8);
        float grit=texture2D(aggregate,tex*.81).g;
        float stain=texture2D(aggregate,tex*.19).r;
        float exposed=smoothstep(.59,.93,faceDir.y);
        float low=1.-smoothstep(.16,.31,point.y);
        float surface=clamp(.55+.86*grit+.52*stain,.5,1.29);
        diffuseColor.rgb*=mix(1.,surface,.45+.55*low);
        diffuseColor.rgb*=1.-.23*rain;
        if (point.y<.065)diffuseColor.rgb*=.5+.5*smoothstep(.12,.32,grit);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.84,.97)*surface,snow*exposed*.85*(1.-low));
        diffuseColor.rgb*=.73+.27*smoothstep(.03,.37,point.y);
      `,
      );
  };
  // Keep the street markings and tactile strips readable through packed snow.
  light.snowpack.cover(detail, 'exposed * low * (point.y < .08 ? .55 : .74)');
  return { detail, contact, finish };
};
