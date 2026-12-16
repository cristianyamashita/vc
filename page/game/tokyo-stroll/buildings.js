Tokyo.architecture = (lighting) => {
  const { T, vec, random, Batch, nearest, distance, offset, PI, segmentDistance } = Tokyo;
  const wall = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const interiors = new T.TextureLoader().load('../mercer-st/assets/interiors.webp');
  interiors.colorSpace = T.SRGBColorSpace;
  const { city, tex, concrete } = lighting.surfaces;
  const brick = tex('bricksOrange'),
    brickNormal = tex('bricksOrange', true);
  const stucco = tex('plaster'),
    stuccoNormal = tex('plaster', true);
  // UV units are window bays and storeys. One material shades every wall,
  // including the changing view in the glass and occupied rooms after dusk.
  wall.onBeforeCompile = (s) => {
    lighting.lamps.shade(s, 'pos');
    Object.assign(s.uniforms, lighting.uniforms, {
      rooms: { value: interiors },
      concrete: { value: concrete.map },
      masonry: { value: brick },
      relief: { value: brickNormal },
      stucco: { value: stucco },
      grainMap: { value: stuccoNormal },
    });
    s.vertexShader =
      'attribute float style; varying vec3 windowUV, pos,faceDir;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      windowUV=vec3(uv,style);
      faceDir=normal;pos=position;`,
      );
    s.fragmentShader =
      `
      varying vec3 windowUV,pos,faceDir;
      ${city}
      uniform float night,sunset,rain,hour;
      uniform vec3 horizon, zenith;
      uniform sampler2D rooms, concrete,masonry,relief,stucco,grainMap;
      float randomBay(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      ` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec2 uv=windowUV.xy;
        float kind=floor(windowUV.z);
        vec2 f=fract(uv);
        vec2 a=abs(f-.5);
        vec2 fw=max(fwidth(uv),vec2(.0001));
        float pane=0.,on=0.;
        vec3 glow=vec3(0.);
        float bay=randomBay(floor(uv)+floor(fract(windowUV.z)*87.+.17));
        vec3 tintBase=diffuseColor.rgb;
        float rough=texture2D(concrete,uv*.71).g;
        float drip=texture2D(concrete,uv*vec2(1.85,.24)).r;
        vec2 grit=vec2(0.);
        if(kind>=0.){
          // Brick, painted render, and ceramic or metal curtain wall panels.
          // Resolve the joints only while they cover a fraction of a pixel.
          float nearWall=1.-smoothstep(.013,.06,max(fw.x,fw.y));
          bool brick=tintBase.r>tintBase.b*2.15;
          float material=fract(windowUV.z);
          if(brick){
            vec2 tc=uv*vec2(1.23,1.46);
            vec3 red=texture2D(masonry,tc).rgb;
            diffuseColor.rgb=mix(tintBase,red*1.32,.68);
            grit=(texture2D(relief,tc).rg-.5)*.49;
          }else if(material>.70){
            float plaster=texture2D(stucco,uv*1.12).r;
            diffuseColor.rgb*=.73+plaster*.55;
            grit=(texture2D(grainMap,uv*1.12).rg-.5)*.65;
          }else{
            vec2 grid=uv*(material<.27?vec2(2.,3.):vec2(11.,21.));
            vec2 tile=fract(grid);
            vec2 border=.5-abs(tile-.5);
            vec2 width=max(fwidth(grid),vec2(.0001));
            float seam=min(border.x/width.x,border.y/width.y);
            float gap=1.-smoothstep(.0,.95,seam);
            float variance=randomBay(floor(grid)+12.5);
            float influence=material<.27?.87:nearWall*.73;
            diffuseColor.rgb*=1.-influence*(gap*.31+.09*(variance-.5));
            grit=(tile-.5)*gap*.36*influence;
          }
          float below=1.-smoothstep(.0,.42,f.y);
          diffuseColor.rgb*=.77+rough*.61;
          diffuseColor.rgb*=1.-(.52-drip)*(.51+.35*below);
          diffuseColor.rgb*=1.-rain*(.08+below*.13);
          bool shop=kind>=6. && uv.y<1.;
          kind=mod(kind,6.);
          bool office=kind==1.||kind==4.;
          vec2 size=shop?vec2(.48,.37):office?vec2(.47,.31):kind==2.?vec2(.27,.22):vec2(.375,.304);
          a.y=abs(f.y-(shop?.45:.53));
          if(kind==3. && !shop) a.y=abs(f.y-.45);
          vec2 edge=(size-a);
          float trim=min(edge.x,edge.y);
          float blur=min(.12,max(fw.x,fw.y)*.55);
          float frame=smoothstep(-.015-blur,-.015+blur,trim);
          pane=smoothstep(.012-blur,.012+blur,min(trim,a.x-.006));
          if(kind==5. && !shop){frame=0.;pane=0.;}
          // Recess, reveal and a narrow sill below the glass.
          float reveal=smoothstep(-.066-blur,-.018+blur,trim)*nearWall;
          float sill=(1.-smoothstep(.0,.024+blur,abs(edge.y+.031)))*step(f.y,.46)*step(-.038,edge.x)*nearWall;
          diffuseColor.rgb=diffuseColor.rgb*(1.-reveal*.3)+sill*.123;
          vec3 metal=mix(vec3(.064,.078,.101),vec3(.35,.38,.4),step(.46,f.y)*.51);
          diffuseColor.rgb=mix(diffuseColor.rgb,metal,frame);
          vec3 eye=normalize(cameraPosition-pos);
          vec3 N=normalize(faceDir)*sign(dot(eye,faceDir));
          vec3 r=reflect(-eye,N);
          vec3 sky=mix(horizon,zenith,smoothstep(-.09,.6,r.y));
          vec3 reflected=sky;
          if(pane>0. && distance(cameraPosition,pos)<95.){
            reflected=skyline(pos+N*.45,r,sky,night);
          }
          float edgeShine=pow(max(0.,1.-abs(dot(N,eye))),2.2);
          float silhouette=.64+.26*bay;
          vec3 glass=(vec3(.012,.027,.048)+reflected*vec3(.41,.54,.68))*silhouette;
          float recess=(1.-smoothstep(.012,.085,trim))*nearWall;
          glass*=1.-.29*recess;
          // Offset rooms from the pane so the window frames shift with
          // the viewer while the furniture appears farther inside.
          float look=dot(eye,cross(N,vec3(0.,1.,0.)));
          vec2 roomUV=vec2(.01+.98*fract(uv.x*.204+fract(windowUV.z)+floor(uv.y)*.618-look*.051),.026+.185*f.y-.022*eye.y);
          if(!shop&&bay>.84)roomUV.x=1.-roomUV.x;
          if(shop) roomUV.y+=.25*(1.+mod(floor(windowUV.z*9.7),3.));
          vec3 room=texture2D(rooms,roomUV).rgb;

          float curtain=smoothstep(.1,.17,abs(f.x-.5))*step(bay,.33);
          room=mix(room,vec3(.45,.41,.35)*(.91+.09*sin(uv.x*72.)),curtain);
          float warm=randomBay(floor(uv)+vec2(.3,1.7));
          room*=mix(vec3(.47,.78,1.18),vec3(1.,.81,.57),smoothstep(.06,.56,warm));
          float late=hour>=12.?smoothstep(21.,24.,hour):1.-smoothstep(4.,7.,hour);
          float threshold=mix(office?.57:.43,office?.945:.85,late);
          on=shop?.74:smoothstep(threshold-.06,threshold+.06,bay)*(.29+.64*warm);
          float blinds=step(.72,bay)*step(.57,f.y);
          room=mix(room,vec3(.64,.49,.32)*(.67+.23*sin(f.y*120.)),blinds);
          vec3 inside=room*(.28+step(.72,bay)*.17);
          vec3 tint=shop?mix(inside,glass,.34):mix(inside,glass,.84);
          diffuseColor.rgb=mix(diffuseColor.rgb,tint,pane);
          glow=pane*(glass*(.19+.39*edgeShine)+room*(.058+on*min(1.,night+sunset*.34)*1.36));
          glow*=1.-.35*recess;
          // Deep shadows just under balcony slabs, also on overcast days.
          float under=1.-smoothstep(0.,.086,1.-f.y);
          diffuseColor.rgb*=1.-.33*under*nearWall;
          diffuseColor.rgb*=.64+.36*smoothstep(.0,.56,pos.y);
          diffuseColor.rgb*=1.-.18*smoothstep(.84,1.,f.y);
          diffuseColor.rgb*=.78+.22*smoothstep(.0,4.,pos.y);
        }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
          #include <normal_fragment_maps>
          vec3 up=mat3(viewMatrix)*vec3(0.,1.,0.);
          normal=normalize(normal+(grit.x*cross(normal,up)+grit.y*up)*(1.-pane));
        `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;',
        );
  };
  const palette = [
    0xe1d2bb, 0xbdb8af, 0x9c9993, 0xc7c4bb, 0xe2ded5, 0xb1a79a, 0xbb8767, 0x8e99a8, 0xf0efe7, 0x777e89, 0xc8bdb4,
    0xa6b7bc, 0xd9c4ac, 0x997567, 0xdcd8d3, 0xd4bb9c,
  ];
  function meshes(houses) {
    const b = new Batch(),
      uv = [],
      styles = [];
    for (const house of houses) {
      const { ring, h, floors, id, use, model } = house,
        rng = random(7321 + id * 347);
      const col =
          model === 'station'
            ? 0xaca99d
            : model === 'noren'
              ? 0xe2d8c6
              : model === 'solamachi'
                ? 0xd9d5c8
                : palette[Math.floor(rng() * palette.length)],
        kind =
          (use === 411
            ? 2
            : use === 412 || use === 413
              ? 3
              : use === 401 || use === 402
                ? 1
                : Math.floor(rng() * 5)) +
          rng() * 0.96;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const a = ring[j],
          p = ring[i],
          len = distance(a, p);
        const cols = Math.max(1, Math.round(len / (kind < 2 ? 2.65 : 3.29)));
        const style = house.tenants?.has(j) ? kind + 6 : len < 1.7 ? -1 : rng() < 0.1 ? 5 : kind;
        b.quad(vec(p.x, 0, p.z), vec(a.x, 0, a.z), vec(a.x, h, a.z), vec(p.x, h, p.z), col);
        uv.push(0, 0, cols, 0, cols, floors, 0, floors);
        styles.push(style, style, style, style);
      }
      const base = b.vertices.length / 3;
      for (const p of ring) {
        b.vertices.push(p.x, h, p.z);
        b.colors.push(0.33, 0.34, 0.36);
        uv.push(p.x / 5, p.z / 5);
        styles.push(-1);
      }
      for (const [i, j, k] of T.ShapeUtils.triangulateShape(
        ring.map((p) => new T.Vector2(p.x, p.z)),
        [],
      ))
        b.indices.push(base + k, base + j, base + i);
    }
    const mesh = b.mesh(wall);
    mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    mesh.geometry.setAttribute('style', new T.Float32BufferAttribute(styles, 1));
    return mesh;
  }

  // Keep the directory and brand palette city-wide, but only rasterize
  // commercial lettering for the streets currently in memory.
  const colours = {
    dining: ['#922c20', '#483533', '#22344b', '#aa4c29'],
    drinks: ['#76251d', '#203345', '#59362c'],
    grocery: ['#237451', '#d36236'],
    coffee: ['#5b382d', '#16453a', '#a45c3d'],
    health: ['#107c79', '#2058a3'],
    stay: ['#2f3c4a', '#5d5150'],
    service: ['#196699', '#585776', '#337c8c'],
    shop: ['#816052', '#3a4858', '#81403d'],
  };
  const brands = [
    [/セブン.?イレブン/, '7-ELEVEN', '#fffaf2', '#087447', ['#f68019', '#049459', '#dd2b1e']],
    [/ファミリーマート/, 'FamilyMart', '#ffffff', '#0074bd', ['#00b257', '#ffffff', '#0582d3']],
    [/ローソンストア100/, 'LAWSON STORE 100', '#137e3d', '#ffffff'],
    [/ローソン/, 'LAWSON', '#0065ae', '#ffffff', ['#0471bf', '#ffffff', '#0471bf']],
    [/ミニストップ/, 'MINI STOP', '#0945a1', '#fff8cf'],
    [/まいばすけっと/, 'まいばすけっと', '#f4f2e7', '#a01253', ['#6ca339', '#f4f2e7', '#b6005a']],
    [/ドトール/, 'DOUTOR', '#201e1f', '#fff6cc'],
    [/スターバックス/, 'STARBUCKS', '#154e40', '#ffffff'],
    [/^Newdays/i, 'NewDays', '#078754', '#ffffec'],
  ];
  const labels = new Map();
  const roadSigns = district.streetNames.map(([name], i) => {
    labels.set(32 + i, [name, '#205599', '#ffffff']);
    return 32 + i;
  });
  const company = new Map();
  for (const store of Tokyo.stores) {
    if (!store.front) continue;
    const { name, category } = store,
      key = category + name;
    if (!company.has(key)) {
      const id = 32 + labels.size;
      const options = colours[category],
        brand = brands.find(([pattern]) => pattern.test(name));
      const dining =
        store.restaurant && !store.model && Tokyo.restaurants.style(store, options[id % options.length]);
      const label = dining
        ? [dining.name, dining.bg, dining.ink, null, dining]
        : brand
          ? brand.slice(1)
          : [name, options[id % options.length], '#fff7e9'];
      labels.set(id, label);
      company.set(key, { id, colour: parseInt(label[1].slice(1), 16), bands: label[3], dining });
    }
    store.sign = company.get(key);
  }
  function lettering(ctx, name, col, ink, x, y, w, h, bands) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
    if (bands) {
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = bands[i];
        ctx.fillRect(x, y + i * 3, w, 3);
        ctx.fillRect(x, y + h - 9 + i * 3, w, 3);
      }
    } else {
      ctx.strokeStyle = ink + '99';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    }
    ctx.fillStyle = ink;
    const japanese = /[一-龯ぁ-んァ-ヶ]/u.test(name);
    const family =
      japanese && ['#922c20', '#483533', '#76251d', '#251e19', '#fff6da'].includes(col) ? 'serif' : 'sans-serif';
    ctx.font = 'bold ' + Math.round(h * (bands ? 0.54 : japanese ? 0.71 : 0.65)) + 'px ' + family;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (!bands && japanese && name.length <= 5) {
      const stride = Math.min(h * 0.97, (w * 0.83) / name.length);
      [...name].forEach((ch, i) =>
        ctx.fillText(ch, x + w / 2 + (i - (name.length - 1) / 2) * stride, y + h * 0.53, stride),
      );
    } else ctx.fillText(name, x + w / 2, y + h * 0.52, w * 0.91);
  }
  function sheet(ids, fixedHeight, columns, density = 1) {
    const canvas = document.createElement('canvas');
    const width = columns * 256;
    const height = fixedHeight + Math.ceil(ids.length / columns) * 52;
    canvas.width = width * density;
    canvas.height = height * density;
    const ctx = canvas.getContext('2d');
    ctx.scale(density, density);
    const slots = new Map();
    ids.forEach((id, i) => {
      const [name, col, ink, bands, dining] = labels.get(id);
      const x = 256 * (i % columns),
        y = fixedHeight + 52 * Math.floor(i / columns);
      slots.set(id, [x, y]);
      if (dining) Tokyo.restaurants.sign(ctx, x, y, dining);
      else lettering(ctx, name, col, ink, x, y, 256, 52, bands);
    });
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 6;
    const material = new T.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xaaaaaa, side: T.DoubleSide });
    return { canvas, width, height, slots, material };
  }
  const shared = sheet(roadSigns, 512, 16);
  const ctx = shared.canvas.getContext('2d');
  const fixed = {
    16: ['JR　両国駅　Ryōgoku', '#147646'],
    17: ['両国国技館', '#2b514b'],
    18: ['東京スカイツリー', '#2b5784'],
    19: ['両国　江戸NOREN', '#473a35'],
    20: ['東京ソラマチ', '#314a68'],
    21: ['東京都慰霊堂', '#554431'],
    22: ['Asahi', '#1b2630'],
    23: ['吾妻橋', '#8e2b24'],
    27: ['東京スカイツリータウン', '#42608b'],
    29: ['都営バス', '#167148'],
    30: ['地下鉄', '#1c6b91'],
    28: ['P', '#204c91'],
  };
  for (const [id, [name, col]] of Object.entries(fixed))
    lettering(ctx, name, col, '#fff6e5', (id % 8) * 512, Math.floor((id - 16) / 8) * 256, 512, 256);
  // Two vending machine fronts. Small coloured cans sit behind a lightbox.
  for (const [index, body] of ['#b42a25', '#16458a'].entries()) {
    ctx.save();
    ctx.translate(index * 512, 256);
    ctx.scale(1, 0.3333);
    ctx.fillStyle = body;
    ctx.fillRect(0, 0, 512, 768);
    ctx.fillStyle = '#ecf6ff';
    ctx.fillRect(24, 22, 464, 399);
    for (let row = 0; row < 3; row++) {
      ctx.fillStyle = '#16212d';
      ctx.fillRect(28, 114 + row * 130, 456, 28);
      for (let i = 0; i < 10; i++) {
        const x = 39 + i * 45,
          y = 47 + row * 130;
        ctx.fillStyle = ['#228069', '#ef4532', '#fab942', '#326cac', '#a34337', '#c0d16e'][(i + row * 4) % 6];
        ctx.fillRect(x, y, 29, 65);
        ctx.fillStyle = '#fff';
        ctx.fillRect(x + 3, y + 21, 22, 17);
        ctx.fillStyle = '#83d0fa';
        ctx.fillRect(x + 3, y + 76, 22, 10);
      }
    }
    ctx.fillStyle = '#173046';
    ctx.fillRect(277, 448, 208, 135);
    ctx.fillRect(44, 602, 424, 113);
    ctx.fillStyle = '#8e9999';
    ctx.fillRect(56, 618, 400, 64);
    ctx.fillStyle = '#fcf6ed';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('冷たい', 134, 504);
    ctx.fillStyle = '#81ef9a';
    ctx.fillRect(310, 466, 119, 31);
    ctx.fillRect(310, 521, 34, 34);
    ctx.restore();
  }
  function shopSigns(stores) {
    if (!stores.length) return;
    const ids = [...new Set(stores.map((s) => s.sign.id))];
    const batch = new Batch();
    // 384 × 78 texels per shop, up from 256 × 52 on the city-wide atlas.
    // UVs stay in logical pixels so the sign fits the exact same frame.
    batch.sheet = sheet(ids, 0, Math.min(8, ids.length), 1.5);
    return batch;
  }
  function sign(b, id, p, y, angle, w, h) {
    const a = offset(p, angle, 0, -w / 2),
      c = offset(p, angle, 0, w / 2);
    const large = id < 32;
    const atlas = b.sheet || shared;
    const [x, top] = large ? [(id % 8) * 512, Math.floor((id - 16) / 8) * 256] : atlas.slots.get(id);
    const u = (x + 2) / atlas.width,
      v = 1 - (top + 2) / atlas.height;
    const right = u + (large ? 508 : 252) / atlas.width,
      bottom = v - (large ? 252 : 48) / atlas.height;
    b.quad(
      vec(a.x, y - h / 2, a.z),
      vec(c.x, y - h / 2, c.z),
      vec(c.x, y + h / 2, c.z),
      vec(a.x, y + h / 2, a.z),
      0xffffff,
    );
    (b.uv ??= []).push(right, bottom, u, bottom, u, v, right, v);
  }
  function signage(b) {
    const { material } = b.sheet || shared;
    const mesh = b.mesh(material);
    if (b.sheet) {
      mesh.geometry.addEventListener('dispose', () => {
        material.map.dispose();
        material.dispose();
      });
    }
    mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
    mesh.castShadow = false;
    return mesh;
  }
  function detail(b, signs, house) {
    if (house.model) return;
    const { h, ring, id, floors } = house,
      rng = random(92003 + id * 389);
    const metal = 0x5e6567,
      cement = 0xd8d4cb;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[j],
        c = ring[i],
        w = distance(a, c);
      if (w < 2.1) continue;
      const mid = { x: (a.x + c.x) / 2, z: (a.z + c.z) / 2 },
        angle = Math.atan2(c.x - a.x, c.z - a.z);
      // Outward normal (dz,-dx). Local X on the box runs along the facade.
      const normal = PI / 2 - angle;
      const spot = (u, v) => offset(mid, normal, v, u);
      const box = (u, y, v, width, height, depth, col) => {
        const p = spot(u, v);
        b.box(p.x, y, p.z, width, height, depth, col, -normal);
      };
      const { road, d } = nearest(mid);
      if (!road || d > 14) continue;
      const facing = segmentDistance(spot(0, 1), road.a, road.b) < d + road.w / 2;
      if (!facing) continue;
      box(0, h - 0.01, 0, w + 0.04, 0.24, 0.25, cement);
      // Deeper jambs for offices and apartment buildings. Subdivide large
      // blank walls with recessed expansion joints and drain spouts.
      if (w > 7 && floors >= 3 && d > 1.05) {
        const divisions = Math.ceil(w / (house.use === 401 ? 6 : 8));
        for (let n = 0; n <= divisions; n++) {
          const u = (n / divisions - 0.5) * (w - 0.29);
          if (n > 0 && n < divisions && house.use !== 401) continue;
          const y0 = house.tenants?.has(j) ? 3.43 : 0;
          box(u, (h + y0) / 2, 0.071, 0.18, h - y0, 0.21, id % 4 ? 0xb9bab4 : 0x89898b);
          box(u + 0.118, (h + y0) / 2, 0.03, 0.026, h - y0, 0.067, 0x555654);
        }
      }
      box(0, 0.26, 0.04, w, 0.28, 0.12, metal);
      const floor = h / floors;
      if (floors > 1 && w > 3.4) {
        const balconies = [412, 413, 414].includes(house.use) && d > 0.95 && rng() < 0.68;
        for (let k = 1; k < floors; k++) {
          const y = k * floor;
          box(0, y, 0.07, w, 0.19, balconies ? 1.16 : 0.25, cement);
          if (balconies) {
            box(0, y + 0.53, 0.59, w, 0.72, 0.1, 0x888f90);
            box(0, y + 1, 0.59, w, 0.07, 0.105, 0x313c49);
            const n = Math.ceil(w / 2.4);
            for (let l = 0; l <= n; l++) box((w - 0.1) * (l / n - 0.5), y + 0.53, 0.59, 0.053, 1.04, 0.11, metal);
          }
        }
      }
      if (w > 4.5 && rng() < 0.64) {
        box(w / 2 - 0.2, h * 0.5, 0.1, 0.12, h, 0.14, metal);
        box(w / 2 - 1.1, h + 0.48, -0.75, 1.37, 1.04, 1.14, cement);
        for (let i = 0; i < 5; i++) box(w / 2 - 1.1, h + 0.19 + i * 0.14, -0.17, 1.14, 0.068, 0.053, metal);
      }
      if (w < 3.2 || floor < 2.95) continue;
      if (floors > 2 && w > 5.1 && d > 1.2 && (id % 3 || w > 10)) {
        // Exterior compressors, drain lines and privacy screens on the
        // narrow service strip at the end of each balcony.
        const u = w * 0.5 - 0.62;
        for (let k = 1; k < Math.min(6, floors); k++) {
          const y = k * floor + 0.57;
          box(u, y, 0.32, 0.88, 0.65, 0.51, 0xc9c8be);
          const a = spot(u - 0.095, 0.579),
            c = spot(u - 0.095, 0.611);
          b.rod(vec(a.x, y, a.z), vec(c.x, y, c.z), 0.25, 0x596262, 10);
          for (let j = -2; j <= 2; j++) box(u - 0.095, y + j * 0.086, 0.618, 0.415, 0.021, 0.024, 0xcaccc4);
        }
      }
      if (house.tenants?.has(j)) continue;
      const span = Math.min(w - 0.32, 10);
      if (w > 6.5 && d > 2.5 && id % 9 === 0) {
        const u = span * 0.5 - 0.89;
        Tokyo.obstacle(spot(u, 0.41), 0.52);
        box(u, 1.03, 0.41, 1.07, 1.8, 0.8, 0x35455b);
        sign(signs, 24 + (id % 2), spot(u, 0.825), 1.05, normal, 1.062, 1.76);
        box(u, 1.96, 0.38, 1.09, 0.07, 0.85, 0xd0d5d8);
      }
      box(0, Math.min(floor - 0.33, 2.6), 0.15, Math.min(w, 3), 0.15, 0.49, 0x5c554e);
      box(0, 1.21, 0.071, 1.21, 2.18, 0.115, 0x44474b);
      box(0.39, 1.08, 0.16, 0.035, 0.44, 0.04, 0xc9c7bd);
      box(-1, 1.1, 0.12, 0.3, 0.44, 0.15, 0x585661);
    }
  }
  function storefront(b, signs, store, vertical) {
    const {
      front,
      normal,
      span,
      sign: { id, colour, bands, dining },
      category,
    } = store;
    const spot = (u, v) => offset(front, normal, v, u);
    const box = (u, y, v, w, h, d, c) => {
      const p = spot(u, v);
      b.box(p.x, y, p.z, w, h, d, c, -normal);
    };
    const half = span / 2;
    const restaurant = category === 'drinks' || category === 'dining';
    const trim = dining?.chain ? 0x333337 : dining?.traditional ? 0x593621 : restaurant ? 0x48332a : 0x444c50;
    const cream = 0xffedd0;
    // Framed street-level glazing, door handles, kickplates and fascia.
    box(0, 0.23, 0.08, span, 0.22, 0.18, trim);
    box(0, 2.46, 0.1, span, 0.15, 0.2, trim);
    const bays = Math.max(2, Math.round(span / 1.42)),
      width = span / bays;
    for (let i = 0; i <= bays; i++) box(i * width - half, 1.33, 0.08, 0.087, 2.34, 0.19, trim);
    const door = (Math.floor(bays / 2) + 0.5) * width - half;
    for (const side of [-1, 1]) box(door + side * (width / 2 - 0.08), 1.32, 0.14, 0.082, 2.21, 0.09, trim);
    box(door, 0.54, 0.115, width - 0.08, 0.52, 0.08, trim);
    box(door - width * 0.32, 1.15, 0.19, 0.038, 0.51, 0.07, cream);
    box(0, 2.89, 0.15, span, 0.82, 0.35, colour);
    sign(signs, id, spot(0, 0.337), 2.89, normal, Math.min(span - 0.04, bands ? 4.45 : 5.55), 0.8);
    if (bands) {
      for (let k = 0; k < bands.length; k++) {
        const col = parseInt(bands[k].slice(1), 16);
        for (const side of [-1, 1])
          if (span > 4.46)
            box(side * (span + 4.45) * 0.25, 3.15 - 0.26 * k, 0.34, (span - 4.45) / 2, 0.265, 0.04, col);
        if (k !== 1) box(0, 1.02 - 0.043 * k, 0.163, span, 0.04, 0.03, col);
      }
    }
    const awning = restaurant || category === 'coffee' || category === 'grocery';
    if (awning) {
      box(0, 2.48, 0.42, span, 0.095, 0.87, trim);
      box(0, 2.38, 0.81, span, 0.17, 0.088, dining?.canopy ?? colour);
      if (dining?.chain) {
        // Deep sloping awning with a bright hem and matching window stripe.
        const p = spot(0, 0.5);
        b.box(p.x, 2.53, p.z, 0.74, 0.034, span, dining.canopy, PI / 2 - normal, -0.26);
        box(0, 2.31, 0.861, span, 0.026, 0.02, cream);
        box(0, 0.93, 0.178, span, 0.063, 0.032, dining.canopy);
        box(0, 1, 0.179, span, 0.018, 0.032, cream);
      } else if (!bands && !dining?.traditional && (category === 'coffee' || id % 4 === 1)) {
        const n = Math.ceil(span / 0.29);
        for (let i = 0; i < n; i++) {
          const u = span * ((i + 0.5) / n - 0.5);
          const col = i % 2 ? 0xffedcf : colour;
          const a = spot(u, 0.483);
          // Fabric strips run down the sloped awning and over its scalloped edge.
          b.box(a.x, 2.62, a.z, 0.846, 0.024, span / n, col, PI / 2 - normal, -0.39);
          box(u, 2.385, 0.867, span / n, 0.164, 0.057, col);
        }
      }
      for (let k = 0; k < Math.floor(span / 1.6); k++)
        box(k * 1.6 + 0.8 - half, 2.416, 0.63, 0.46, 0.024, 0.11, cream);
    }
    if (
      dining
        ? dining.traditional
        : restaurant &&
          !/カレー|アジア|インド|マクドナルド|バーガー|サイゼリヤ|ピザ|ガスト|ケバブ|イタリア/.test(
            store.name,
          )
    ) {
      if (dining && span > 3.5) {
        for (const s of [-1, 1])
          for (let i = 0; i < 4; i++)
            box(s * (half - 0.05 - 0.074 * i), 1.34, 0.193, 0.038, 2.18, 0.05, 0x865233);
      }
      const n = Math.floor(width / 0.28);
      for (let i = 0; i < n; i++)
        box(door + width * ((i + 0.5) / n - 0.5), 2.07, 0.31, width / n - 0.018, 0.55, 0.042, colour);
      // Paper lantern with ribs and dark lacquer caps.
      const p = spot(-half + 0.34, 0.53);
      const section = (y, h, r, c) => b.rod(vec(p.x, y, p.z), vec(p.x, y + h, p.z), r, c, 10);
      section(1.64, 0.74, 0.126, 0x302821);
      section(1.71, 0.58, 0.202, ['sushi', 'soba'].includes(dining?.meal) ? 0xffedc0 : 0xe8431d);
      for (let i = 0; i < 7; i++) section(1.73 + i * 0.09, 0.012, 0.205, 0x8a221b);
      box(-half + 0.34, 2, 0.74, 0.12, 0.29, 0.024, cream);
    } else if (span > 4.5 && category === 'service') {
      // Notices on the inside of the shop window.
      for (let i = 0; i < 3; i++) {
        const u = -half + 0.36 + i * 0.46;
        box(u, 1.58, 0.18, 0.39, 0.59, 0.022, cream);
        box(u, 1.69, 0.201, 0.32, 0.25, 0.018, [0xd85a34, 0xe3b338, colour][i]);
        box(u, 1.43, 0.201, 0.27, 0.044, 0.018, trim);
      }
    }
    // Japanese storefronts often set a menu and potted shrubs on the apron.
    if (span > 4 && nearest(front).d > 1.85) {
      const u = half - 0.43;
      const p = spot(u, 0.47);
      Tokyo.obstacle(p, 0.33);
      b.rod(vec(p.x, 0.135, p.z), vec(p.x, 0.53, p.z), 0.194, restaurant ? 0x6c4233 : 0x9c9281, 8, 1.34);
      for (let i = 0; i < 10; i++) {
        const q = spot(u + Math.sin(i * 4) * 0.16, 0.48 + Math.cos(i * 4) * 0.145);
        b.rod(
          vec(p.x, 0.49, p.z),
          vec(q.x, 0.77 + 0.31 * Math.cos(i * 2.16) ** 2, q.z),
          0.143,
          i % 2 ? 0x638749 : 0x357044,
          5,
          0.37,
        );
      }
      if (restaurant || category === 'coffee') {
        const left = 0.59 - half;
        Tokyo.obstacle(spot(left, 0.61), 0.32);
        if (!dining?.kiosk) {
          box(left, 0.68, 0.61, 0.63, 0.96, 0.085, 0x794d38);
          box(left, 0.74, 0.668, 0.55, 0.76, 0.026, 0x213632);
          if (!dining) {
            for (let i = 0; i < 6; i++)
              box(left, 0.95 - 0.081 * i, 0.69, i % 2 ? 0.39 : 0.32, 0.018, 0.014, i % 2 ? 0xffebbd : cream);
          }
          for (const s of [-1, 1]) box(left + s * 0.275, 0.64, 0.61, 0.042, 1.03, 0.085, trim);
        }
      }
    }
    if (!vertical && span > 3.4) {
      const u = half - 0.18;
      box(u, 3.21, 0.7, 0.164, 0.53, 1.32, trim);
      for (const s of [-1, 1]) sign(signs, id, spot(u + s * 0.087, 0.7), 3.21, normal + (s * PI) / 2, 1.3, 0.48);
    }
  }
  return { meshes, detail, sign, signage, shopSigns, storefront, roadSigns };
};
