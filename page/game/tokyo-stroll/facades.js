// A local frame per street elevation. X runs from left to right as seen from
// the pavement. Z points out of the building. Batches stay in world space for
// the skyline lookup, fog and planar reflections.
Tokyo.facades = (scene, light, windows, put, architecture) => {
  const { T, Batch, vec, sin, cos, PI, random, distance } = Tokyo;
  const stone = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  stone.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, light.uniforms, { grain: { value: light.concrete.map } });
    s.vertexShader =
      'varying vec3 xyz,axis;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nxyz=position;axis=abs(normal);');
    s.fragmentShader =
      'varying vec3 xyz,axis; uniform sampler2D grain; uniform float rain;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 uv=vec2(dot(xyz.xz,axis.zx),xyz.y);
      vec2 tile=uv*vec2(10.,17.);
      vec2 a=abs(fract(tile+.5)-.5)/max(fwidth(tile),vec2(.001));
      vec2 b=abs(fract(uv*.48+.5)-.5)/max(fwidth(uv*.48),vec2(.001));
      float joint=1.-smoothstep(.025,.95,min(a.x,a.y));
      float seam=1.-smoothstep(.0,.85,min(b.x,b.y));
      float wear=texture2D(grain,uv*.19).g;
      joint*=1.-smoothstep(.28,.81,max(fwidth(tile.x),fwidth(tile.y)));
      seam*=1.-smoothstep(.32,.95,max(fwidth(uv.x),fwidth(uv.y))*.48);
      diffuseColor.rgb*=(.94+.34*wear-.2*joint-.17*seam)*(1.-rain*.12);
    `,
      );
  };
  const glass = new T.ShaderMaterial({
    fog: true,
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...light.uniforms },
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 pos,face,tint;
      varying vec2 panel;
      varying float frosted;
      void main(){
        pos=position;face=normal;tint=color;
        frosted=floor(uv.x*.5);
        panel=uv-vec2(2.*frosted,0.);
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      ${light.surfaces.city}
      varying vec3 pos,face,tint;
      varying vec2 panel;
      varying float frosted;
      uniform vec3 zenith,horizon;
      uniform float night,sunset,rain;
      void main(){
        vec3 ray=normalize(pos-cameraPosition), N=normalize(face);
        vec3 ref=reflect(ray,N);
        vec3 sky=mix(horizon,zenith,smoothstep(.02,.89,ref.y));
        vec3 view=skyline(pos+N*.23,ref,sky,night);
        float fresnel=pow(1.-abs(dot(ray,N)),2.);
        float seed=fract(tint.r*239.+tint.g*71.);
        vec2 uv=panel+vec2(dot(ray,cross(N,vec3(0,1,0))),ray.y)*.29;
        vec2 edge=min(panel,1.-panel);
        float ao=smoothstep(.0,.067,min(edge.x,edge.y));
        float blind=smoothstep(.0,.66,seed)*step(.54+seed*.31,panel.y);
        float tube=step(.64,seed)*step(.86,uv.y)*step(uv.y,.891)*step(.16,uv.x)*step(uv.x,.85);
        vec3 room=tint*(.35+.34*seed+.22*panel.y)+tube*.48;
        room=mix(room,vec3(.335,.45,.53)*(.85+.1*cos(uv.y*216.)),blind*.65);
        float lit=smoothstep(.4,.56,seed);
        room=mix(room, (.006+lit*vec3(.71,.532,.33))*(.56+.52*uv.y+.1*cos(uv.x*19.)+tube),night);
        vec3 rgb=mix(room,view,(.205+.38*fresnel+rain*.06)*(1.-night*.47));
        // Diffused light passes through the privacy film across the entire
        // shopfront. Upper transoms pick up the cooler ceiling fixtures.
        if(frosted>1.5){
          // Clear lobby glass. Keep the continuous reflection across adjacent doors.
          rgb=mix(tint*.48,view,.105+.38*fresnel+rain*.06);
          rgb+=night*vec3(.12,.098,.066)*(.53+.47*panel.y);
        }else if(frosted>.5){
          float glow=.56+.26*panel.y+.09*sin(pos.z*4.5+ray.z*1.3)+.09*cos(pos.z*2.3);
          vec3 backlight=mix(vec3(.43,.372,.287),vec3(.30,.381,.426),step(2.,pos.y));
          rgb=mix(mix(tint*.63,backlight,night)*glow,view,.09+.13*fresnel);
          // The wire reinforcement in the frosted glass fades out across the street.
          float across=dot(pos,cross(N,vec3(0.,1.,0.)));
          vec2 wire=(across+vec2(pos.y,-pos.y))*39.;
          vec2 detail=abs(fract(wire+.5)-.5)/max(fwidth(wire),vec2(.001));
          float grid=(1.-smoothstep(.0,.68,min(detail.x,detail.y)))*(1.-smoothstep(.22,.67,fwidth(wire.x)));
          rgb*=1.-.25*grid;
          if(pos.y>2.){
            float pool=pow(max(0.,1.-abs(panel.x-.5)*1.94),2.)*panel.y;
            rgb*=.68+.24*pool;
            rgb+=night*vec3(.065,.094,.116)*pow(panel.y,4.);
          }
        }
        gl_FragColor=vec4(rgb*(.74+.26*ao),1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  function printed(map) {
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    const m = new T.MeshLambertMaterial({
      map,
      emissiveMap: map,
      emissive: 0x989898,
      alphaTest: 0.36,
      side: T.DoubleSide,
    });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, light.uniforms);
      s.fragmentShader =
        'uniform float night,sunset;\n' +
        s.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=.48+night*2.05+sunset*.62;',
        );
    };
    return m;
  }
  // Each zone owns its print sheet. Loading a new neighbourhood does
  // not repack or re-upload the signs of any other neighbourhood.
  function makeKit({ width, height, texture }, register = put) {
    const art = document.createElement('canvas');
    art.width = width;
    art.height = height;
    const ctx = art.getContext('2d');
    const logoTexture = new T.CanvasTexture(art);
    const ink = printed(logoTexture);
    const owned = new Set([logoTexture, ink]);
    let menu, food;
    if (texture) {
      food = new T.TextureLoader().load(texture);
      menu = printed(food);
      owned.add(food);
      owned.add(menu);
    }
    const locations = [];
    const picks = new Set();
    const regions = {};
    let ax = 0,
      ay = 0,
      row = 0;
    function label(id, w, h, bg, paint) {
      if (ax + w > width) {
        ay += row + 5;
        ax = row = 0;
      }
      if (w > width || ay + h > height) throw Error('Sign sheet full');
      ctx.save();
      ctx.translate(ax, ay);
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
      }
      const write = (text, x, y, font, color, width = w) => {
        ctx.font = font;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillStyle = color;
        ctx.fillText(text, x, y, width);
      };
      paint(ctx, write, w, h);
      ctx.restore();
      regions[id] = [ax / width, 1 - (ay + h) / height, (ax + w) / width, 1 - ay / height];
      ax += w + 5;
      row = Math.max(row, h);
    }
    function site(name, x, z, range = 470, material = light.snowpack.groundDetails) {
      const group = new T.Group(),
        solid = new Batch(),
        tile = new Batch(),
        panes = new Batch(),
        signs = new Batch(),
        foodArt = new Batch(),
        bulbs = new Batch(),
        shops = new Batch(),
        pools = new Batch();
      const rng = random(Math.abs(Math.round(x * 377 + z)));
      group.name = name;
      function side(x, z, yaw) {
        const co = cos(yaw),
          si = sin(yaw);
        const at = (u, v) => ({ x: x + co * u + si * v, z: z - si * u + co * v });
        function face(u, v, turn = 0) {
          const q = at(u, v);
          return side(q.x, q.z, yaw + turn);
        }
        function v3(u, y, v) {
          const p = at(u, v);
          return vec(p.x, y, p.z);
        }
        function box(u, y, v, w, h, d, c, b = solid, roll = 0) {
          const p = at(u, v);
          b.box(p.x, y, p.z, w, h, d, c, yaw, roll);
        }
        function beam(a, b, r, c, n = 6, top = 1) {
          solid.rod(v3(...a), v3(...b), r, c, n, top);
        }
        function rect(b, u, y, v, w, h, col, [l, bot, r, t] = [0, 0, 1, 1]) {
          const left = u - w / 2,
            right = u + w / 2,
            low = y - h / 2,
            high = y + h / 2;
          b.quad(v3(left, low, v), v3(right, low, v), v3(right, high, v), v3(left, high, v), col);
          (b.uv ??= []).push(l, bot, r, bot, r, t, l, t);
        }
        function pane(u, y, v, w, h, col = 0x7391a3, frosted = false) {
          const c = new T.Color(col).multiplyScalar(0.86 + rng() * 0.21);
          // Separate UV intervals select blinds, privacy film or clear panes in one draw call.
          const start = frosted === 'clear' ? 4 : frosted ? 2 : 0;
          rect(panes, u, y, v, w, h, c, [start, 0, start + 1, 1]);
        }
        function sign(id, u, y, v, w, h) {
          rect(signs, u, y, v, w, h, 0xffffff, regions[id]);
        }
        // Map one label over a tilted board or a folded fabric strip.
        function strip(id, columns, from = 0, to = 1) {
          const [l, low, r, high] = regions[id];
          const bottom = low + (high - low) * from, top = low + (high - low) * to;
          const u = (i) => l + ((r - l) * i) / (columns.length - 1);
          for (let i = 1; i < columns.length; i++) {
            const [a, d] = columns[i - 1], [b, c] = columns[i];
            signs.quad(v3(...a), v3(...b), v3(...c), v3(...d), 0xffffff);
            (signs.uv ??= []).push(u(i-1), bottom, u(i), bottom, u(i), top, u(i-1), top);
          }
        }
        function print(top, u, y, v, w, h) {
          rect(
            foodArt,
            u,
            y,
            v,
            w,
            h,
            0xffffff,
            top ? [0.002, 0.662, 0.998, 0.998] : [0.002, 0.002, 0.998, 0.656],
          );
        }
        function window(u, y, v, w, h, n = 3, col = 0x7092a6, trim = 0x31393e, frosted = false) {
          box(u, y, v, w + 0.105, h + 0.12, 0.09, trim);
          for (let i = 0; i < n; i++) {
            const a = u + w * ((i + 0.5) / n - 0.5);
            pane(a, y, v + 0.052, w / n - 0.047, h, col, frosted);
          }
          box(u, y - h / 2 - 0.063, v + 0.043, w + 0.12, 0.047, 0.145, trim);
        }
        function shop(u, v, span, category, name = '', times = {}) {
          windows.windowPane(shops, pools, { front: at(u, v), normal: PI - yaw, span, category, name, ...times });
        }
        function bush(u, v, h, r, base = 0.13) {
          Tokyo.obstacle(at(u, v), r * 0.7);
          beam([u, base, v], [u, base + h * 0.81, v], r * 0.1, 0x705235);
          const p = at(u, v);
          register(p, 'shrubs', { ...p, h, r, base });
        }
        function rail(u, v, w, colour = 0x285746) {
          for (let i = 0; i <= w; i += 2) {
            beam([u + i, 0.14, v], [u + i, 0.94, v], 0.045, colour);
            Tokyo.obstacle(at(u + i, v), 0.065);
            if (i === w) break;
            for (const y of [0.31, 0.89]) beam([u + i, y, v], [u + i + 2, y, v], 0.036, colour);
            for (let k = 0; k < 8; k++) {
              const a = (k * PI) / 8,
                b = ((k + 1) * PI) / 8;
              beam(
                [u + i + 1 - 0.9 * cos(a), 0.31 + 0.51 * sin(a), v],
                [u + i + 1 - 0.9 * cos(b), 0.31 + 0.51 * sin(b), v],
                0.024,
                colour,
                5,
              );
            }
          }
        }
        function tree(u, v, size, details) {
          const p = at(u, v);
          register(p, 'trees', { ...p, size, ...details });
        }
        function footprint(u, v, w, d, h) {
          Tokyo.footprint(
            [
              at(u - w / 2, v - d / 2),
              at(u + w / 2, v - d / 2),
              at(u + w / 2, v + d / 2),
              at(u - w / 2, v + d / 2),
            ],
            h,
          );
        }
        return { at, face, box, beam, pane, window, print, sign, strip, shop, bush, rail, tree, rect, v3, footprint };
      }
      function finish(extra, clickable = []) {
        if (extra) {
          group.add(extra);
          // Extra meshes are specific to this model (fountain, menu, poster).
          extra.traverse((o) => {
            if (!o.material) return;
            owned.add(o.material);
            if (o.material.map) owned.add(o.material.map);
          });
        }
        const shop = Tokyo.stores.find((s) => s.model === name.toLowerCase());
        for (const [b, m] of [
          [solid, material],
          [tile, stone],
          [panes, glass],
          [signs, ink],
          [foodArt, menu],
          [bulbs, light.light],
        ]) {
          if (!b.vertices.length) continue;
          const mesh = b.mesh(m);
          if (b.uv) mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
          if (b === signs || b === foodArt || b === bulbs || b === panes) mesh.castShadow = false;
          if (b === signs || b === foodArt) clickable.push(mesh);
          group.add(mesh);
        }
        if (shop)
          for (const mesh of clickable) {
            mesh.userData.shop = shop;
            picks.add(mesh);
            Tokyo.shopSigns.push(mesh);
          }
        windows.finish(group, shops, pools);
        scene.add(group);
        locations.push({ x, z, group, range });
        return group;
      }
      return { side, solid, tile, bulbs, finish, rng };
    }
    function show(p) {
      for (const place of locations) place.group.visible = distance(place, p) < place.range;
    }
    function dispose() {
      Tokyo.shopSigns = Tokyo.shopSigns.filter((m) => !picks.has(m));
      for (const { group } of locations) {
        scene.remove(group);
        group.traverse((o) => o.geometry?.dispose());
      }
      for (const object of owned) object.dispose();
    }
    return { site, label, PI, put: register, light, image: food, show, dispose };
  }
  Tokyo.shopSigns = [];
  const kit = makeKit({ width: 2048, height: 512 });
  const { site, label } = kit;
  Tokyo.brastelGround(site('Brastel ground', -663, 237).side);
  const riverFinish = Tokyo.riverFinish(random(315));
  Tokyo.bridge.build(kit, light, riverFinish);
  Tokyo.riverside(kit, riverFinish);
  Tokyo.yasuda.build(kit);
  Tokyo.museum.build(kit);
  // North side of the public building in Yokokawa 4-chome. Keep the
  // entrance and the player's release point in the same local frame.
  {
    const { side, tile, bulbs, finish } = site('Honjo Police', 1200.5, -233.65, 190);
    const front = side(1200.5, -233.65, PI + 0.0493);
    const { box, beam, at } = front;
    Tokyo.policeStation = {
      ...at(-2.63, 6.53),
      key: 'policeStation',
      lookAt: at(0, 0),
      pitch: 0.16,
    };
    label('precinct', 628, 90, '#142641', (c, write) => {
      write('警視庁   本所警察署', 314, 32, 'bold 43px sans-serif', '#f5e2ac');
      write('H O N J O    P O L I C E    S T A T I O N', 314, 70, 'bold 17px Arial', '#e6f2ff');
    });
    box(0, 2.5, 0.18, 15.4, 4.92, 0.48, 0xb1ac9f, tile);
    box(0, 3.61, 1.34, 9.9, 0.54, 2.74, 0x40485a);
    box(0, 3.97, 1.34, 10.14, 0.16, 2.82, 0xcdc7b0);
    box(0, 3.68, 2.72, 6.02, 0.91, 0.1, 0xb29c6c);
    front.sign('precinct', 0, 3.68, 2.78, 5.91, 0.83);
    front.window(0, 1.75, 0.5, 5.94, 3.08, 6, 0x8caaac, 0x333e48);
    for (const s of [-1, 1]) {
      front.window(6 * s, 1.92, 0.5, 2.5, 2.31, 3, 0x8397af, 0x464e58, true);
      box(0.09 * s, 1.22, 0.6, 0.05, 0.66, 0.052, 0xc2c5c3);
      box(1.48 * s, 1.12, 0.566, 2.93, 0.09, 0.023, 0xe3eba5);
      box(1.76 * s, 3.32, 1.82, 1.4, 0.045, 0.15, 0xffedc0, bulbs);
      light.lamps.add(at(1.76 * s, 1.82), 3.22, 0xffeacf, 23, 8);
      box(3.93 * s, 1.73, 2.26, 0.54, 3.39, 0.58, 0xb6b4ad, tile);
      Tokyo.obstacle(at(3.93 * s, 2.26), 0.34);
      box(3.93 * s, 2.65, 2.62, 0.3, 0.38, 0.16, 0x272f41);
      box(3.93 * s, 2.65, 2.73, 0.2, 0.28, 0.12, 0xff0a09, bulbs);
      light.lamps.add(at(3.93 * s, 2.96), 2.65, 0xff1920, 2, 4);
      for (let i = 0; i < 3; i++) {
        const u = s * (3 + i * 1.23);
        beam([u, 0.12, 3.98], [u, 0.88, 3.98], 0.085, 0x79848e, 10);
        beam([u, 0.72, 3.98], [u, 0.79, 3.98], 0.09, 0xffce63, 10);
        Tokyo.obstacle(at(u, 3.98), 0.09);
      }
      front.bush(6 * s, 1.8, 1.43, 0.72);
    }
    finish();
  }
  Tokyo.kokugikan.build(kit);
  const regions = Tokyo.regions(makeKit, scene, architecture);
  return { main: kit.show, regions };
};
