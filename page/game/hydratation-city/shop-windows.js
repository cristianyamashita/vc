import * as T from 'three';
import { box, gaze, shared } from './facades.js';
import { furnish, groundRoom, shops } from './shops.js';
import { cabin, stairwell, storey } from './addresses.js';
import { assembly, floors, furnisher, look, palettes } from './shop-rooms.js';

// What is seen through the glass of a shop is a photograph of its own room, with the
// same plan and the same width as the one behind its door. Nothing is photographed before
// somebody is near: then the room is built once, off the screen, and taken from the front
// and the sides: what stands near the window, what stands further in, what lines the walls
// and the stairs at the back. The shader puts the pictures at their depth and draws the
// floor, walls and ceiling. A new shop takes the place of the one furthest away, and when
// the avenue is out of sight for a while the memory is given back.
const { PI } = Math;
const cells = [...shops, 'lobby', 'depot'];
const D = 11, H = 3.2, split = -4;
// The stairs and the elevator are behind the shop.
const deep = D + stairwell.aisle + stairwell.width;
const columns = 4, rows = 8, span = 126, patience = 1200;
// Place of each picture in its cell: left, bottom, width and height.
const views = {
  near: [0, 0.5, 0.6, 0.5], back: [0.6, 0.5, 0.4, 0.5], left: [0, 0, 0.35, 0.5], right: [0.35, 0, 0.35, 0.5], rear: [0.7, 0, 0.3, 0.5],
};
// Flight, rail and doors of the elevator as visit-view.js has them on the ground floor
function stairs(put, W) {
  const { half, steps, width } = stairwell, tread = (2 * half) / steps, front = -D - stairwell.aisle, z = front - width / 2, m = new T.Matrix4();
  const part = (color, x, y, at, w, h, d, glow) => put('box', color, m.clone().makeScale(w, h, d).setPosition(x, y, at), glow);
  for (let i = 0; i < steps; i++) part(i % 2 ? 0x7d878c : 0x737e84, -half + (i + 0.5) * tread, ((i + 1) * storey) / steps - 0.16, z, tread, 0.32, width);
  part(0x25333c, 0, 0.94, front, 2 * half, 0.09, 0.09);
  for (let i = 0; i <= 14; i++) part(0x25333c, -half + (i * 2 * half) / 14, 0.45, front, 0.045, 0.9, 0.045);
  const slim = Math.min(0.95, W / 4 - half / 2), x = Math.min(half + 2.55, W / 2 - slim);
  part(0x39444a, x, cabin.tall / 2, -deep + 0.05, 2 * slim, cabin.tall, 0.06);
  for (const s of [-1, 1]) part(0xaab3b6, x + (s * slim) / 2, 1.05, -deep + 0.1, slim - 0.07, 2.1, 0.06);
  part(0x17574b, -half - 0.71, 1.9, -deep + 0.1, 1.17, 0.52, 0.05), part(0xffecc2, -half - 0.71, 2.48, -deep + 0.1, 1.1, 0.07, 0.05, true);
}

export function shopGlass() {
  const coarse = matchMedia('(pointer: coarse)').matches;
  let wide, tall;
  // Each bay with glass: which shop it is, and where its photograph is, or -1
  const bays = [], slots = Array(columns * rows).fill(null);
  let places;
  const colors = new Float32Array(cells.length * 5 * 4), color = new T.Color();
  const paletteOf = (cell) => (typeof cell === 'string' ? palettes[cell] : look(cell));
  cells.forEach((cell, i) => {
    const { wall, dado, floor, ceiling = 0xa79c8e } = paletteOf(cell), [tones, long, across] = floors[floor];
    [wall, dado, tones[0], tones[1], ceiling].forEach((tint, j) => {
      color.set(tint).toArray(colors, (i * 5 + j) * 4);
      colors[(i * 5 + j) * 4 + 3] = j === 2 ? long : across;
    });
  });
  const shell = new T.DataTexture(colors, 5, cells.length, T.RGBAFormat, T.FloatType);
  shell.needsUpdate = true;
  const uniforms = { ...shared, shopRooms: { value: null }, shopShell: { value: shell }, shopBays: { value: null } };
  const material = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0, emissive: 0x9a8f80 });
  material.customProgramCacheKey = () => 'shop-glass';
  const rect = ([x, y, w, h]) => `vec4(${[x, y, w, h].map((v) => v.toFixed(3))})`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      'attribute vec4 room;attribute float clear;varying vec3 vGaze;varying vec4 vRoom;varying float vClear;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        ${gaze}
        vClear=clear;
        // Metres from the left wall and from the floor
        vRoom=vec4(room.x+(position.x+.5)*length(instanceMatrix[0].xyz),room.y+(position.y+.5)*length(instanceMatrix[1].xyz),room.zw);`,
      );
    shader.fragmentShader =
      `varying vec4 vRoom;varying float vClear;
      uniform sampler2D shopRooms,shopShell,shopBays;
      ` +
      box.replace('uniform sampler2D roomArt,grime;', '') +
      `
      vec4 photo(vec4 view,vec2 q,float slot,float lod){
        q=clamp(q,vec2(.006,.012),vec2(.994,.988));
        vec2 at=vec2(mod(slot,${columns}.),floor(slot/${columns}.))+view.xy+q*view.zw;
        vec4 c=textureLod(shopRooms,at/vec2(${columns}.,${rows}.),lod);
        float a=smoothstep(.25,.75,c.a);
        c.rgb/=max(c.a,.2);
        return vec4(c.rgb*c.rgb,a);
      }
      vec3 shade(float cell,float column){return texelFetch(shopShell,ivec2(int(column),int(cell)),0).rgb;}
      ` +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
          float gazeRange=length(vGaze);
          // The Low preset and the far end of the avenue see a flat picture.
          float nearby=roomPower*(1.-smoothstep(roomReach*.65,roomReach,gazeRange));
          float glassy=vClear*.95+.02;
          vec2 slant=nearby*vGaze.xy/max(vGaze.z,.02),way;
          vec4 kept=texelFetch(shopBays,ivec2(int(vRoom.w+.5),0),0);
          float cell=kept.r,slot=kept.g,wide=vRoom.z;
          vec2 from=vRoom.xy,area=vec2(wide,${H.toFixed(1)});
          float t=roomHit(from,slant,vec2(0.),area-vec2(0.,.05),${deep.toFixed(1)},way);
          vec3 hit=vec3(from+slant*t,t),shopLight;
          float lod=clamp(log2(gazeRange*${coarse ? '.05' : '.09'}),0.,3.5);
          float low=step(hit.y,1.);
          if(t>=${deep.toFixed(1)}-.001)shopLight=.5*mix(shade(cell,0.),shade(cell,1.),low)*(.72+.12*hit.y);
          else if(way.y<way.x){
            if(slant.y>0.){
              vec2 lamp=abs(vec2(fract(hit.x/wide*2.)-.5,fract(hit.z/3.)-.5));
              shopLight=.62*shade(cell,4.)+1.3*(1.-smoothstep(.17,.2,lamp.x))*(1.-smoothstep(.04,.07,lamp.y));
            }else{
              vec4 tones=texelFetch(shopShell,ivec2(2,int(cell)),0),other=texelFetch(shopShell,ivec2(3,int(cell)),0);
              vec2 tile=floor(vec2(hit.x/other.a,hit.z/tones.a+(tones.a>other.a*2.?plotHash(vec2(floor(hit.x/other.a),3.)):0.)));
              float odd=tones.a>other.a*2.?plotHash(tile):mod(tile.x+tile.y,2.);
              shopLight=mix(tones.rgb,other.rgb,mix(odd,.5,smoothstep(12.,50.,gazeRange)))*mix(1.,.6,smoothstep(1.,10.,hit.z));
            }
          }else{
            shopLight=.6*mix(shade(cell,0.),shade(cell,1.),low)*(.72+.12*hit.y);
          }
          shopLight*=mix(1.,.6,smoothstep(2.,${deep.toFixed(1)},hit.z));
          if(slot>=0.){
            // What lines the walls comes 0.6 m into the room.
            float lining=slant.x<0.?(.6-from.x)/slant.x:(wide-.6-from.x)/slant.x;
            if(abs(slant.x)>.001&&lining>0.&&lining<t+.01){
              vec3 there=vec3(from+slant*lining,lining);
              float along=there.z/${deep.toFixed(1)};
              vec4 lined=slant.x<0.?photo(${rect(views.left)},vec2(along,there.y/area.y),slot,lod):photo(${rect(views.right)},vec2(1.-along,there.y/area.y),slot,lod);
              shopLight=mix(shopLight,lined.rgb*.85*mix(1.,.7,smoothstep(2.,${deep.toFixed(1)},there.z)),lined.a);
            }
            if(t>12.4){
              vec4 rear=photo(${rect(views.rear)},(from+slant*12.4)/area,slot,lod);
              shopLight=mix(shopLight,rear.rgb*.62,rear.a);
            }
            if(t>5.8){
              vec4 back=photo(${rect(views.back)},(from+slant*5.8)/area,slot,lod);
              shopLight=mix(shopLight,back.rgb*.82,back.a);
            }
            if(t>1.5){
              vec4 near=photo(${rect(views.near)},(from+slant*1.5)/area,slot,lod);
              shopLight=mix(shopLight,near.rgb,near.a);
            }
          }
          // Part of the light comes from the street, the rest from its lamps.
          diffuseColor.rgb=shopLight*.34;`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          roughnessFactor=mix(.9,.12,glassy);`,
        )
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=shopLight;');
  };

  // The camera sees in linear light. The square root keeps the dark colours in 8 bits.
  const encoded = (m) => {
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.rgb=sqrt(clamp(gl_FragColor.rgb,0.,1.));');
    };
    return m;
  };
  const paints = [encoded(new T.MeshLambertMaterial()), encoded(new T.MeshBasicMaterial())];
  let studio, target, turn = 0, idle = 0;
  function photograph(gpu, { bay, cell: index, W }, slot) {
    const cell = cells[index], items = typeof cell === 'string' ? groundRoom(cell, W) : furnish(cell.type, W, D, cell.flip);
    const groups = {};
    const sets = Object.fromEntries(['near', 'back'].flatMap((depth) => ['left', 'mid', 'right'].map((side) => [depth + side, assembly(paints)])));
    let put;
    const draw = furnisher((...piece) => put(...piece), paletteOf(cell), bay.address.id);
    for (const o of items) {
      const lined = o.turn % 2 && Math.abs(o.x) + o.w / 2 > W / 2 - 0.6;
      put = sets[(o.z > split ? 'near' : 'back') + (lined ? (o.x < 0 ? 'left' : 'right') : 'mid')].put;
      draw(o);
    }
    sets.rear = assembly(paints);
    stairs(sets.rear.put, W);
    for (const [key, set] of Object.entries(sets)) {
      studio.scene.add((groups[key] = new T.Group()));
      set.build(groups[key]);
    }
    const { camera } = studio, column = slot % columns, row = Math.floor(slot / columns);
    for (const [view, [x, y, w, h]] of Object.entries(views)) {
      // The smaller copies for the distance are made with the last picture.
      target.texture.generateMipmaps = view === 'rear';
      const front = ['near', 'back', 'rear'].includes(view);
      for (const [key, group] of Object.entries(groups)) group.visible = front ? key.startsWith(view) : key.endsWith(view);
      const half = front ? W / 2 : deep / 2;
      Object.assign(camera, { left: -half, right: half, top: H / 2, bottom: -H / 2, near: 0.01, far: 18 });
      camera.position.set(0, H / 2, front ? 0.5 : -deep / 2);
      camera.rotation.y = view === 'left' ? PI / 2 : view === 'right' ? -PI / 2 : 0;
      camera.updateProjectionMatrix();
      target.viewport.set((column + x) * wide, (row + y) * tall, w * wide, h * tall);
      target.scissor.copy(target.viewport);
      gpu.setRenderTarget(target);
      gpu.render(studio.scene, camera);
    }
    for (const group of Object.values(groups)) {
      group.children.forEach((mesh) => mesh.dispose());
      studio.scene.remove(group);
    }
  }
  // Gives a bay of the avenue its number, for the shader.
  function add(bay, W) {
    const known = bays.findIndex((o) => o.bay === bay);
    if (known >= 0) return known;
    return bays.push({ bay, W, cell: typeof bay.shop === 'object' ? bay.shop.id : bay.shop === 'lobby' ? shops.length : shops.length + 1, slot: -1, far: Infinity }) - 1;
  }
  const mark = (o, slot) => {
    if (o.slot >= 0) slots[o.slot] = null;
    o.slot = slot;
    if (slot >= 0) slots[slot] = o;
    places.image.data[bays.indexOf(o) * 4 + 1] = slot;
    places.needsUpdate = true;
  };
  function forget() {
    for (const o of bays) if (o.slot >= 0) mark(o, -1);
    target?.dispose();
    target = uniforms.shopRooms.value = null;
  }
  // One shop per frame at most: the nearest one whose front can be seen from `q`
  function bake(gpu, q) {
    if (!places) {
      places = new T.DataTexture(new Float32Array(bays.length * 4), bays.length, 1, T.RGBAFormat, T.FloatType);
      bays.forEach((o, i) => places.image.data.set([o.cell, -1, 0, 0], i * 4));
      places.needsUpdate = true;
      uniforms.shopBays.value = places;
    }
    // In the Low preset the glass shows no rooms.
    const power = shared.roomPower.value > 0;
    let best;
    turn = 0;
    for (const o of bays) {
      const x = q.x - o.bay.x, z = q.z - o.bay.z;
      o.far = power && x * o.bay.nx + z * o.bay.nz > -0.5 ? Math.hypot(x, z) : Infinity;
      if (o.far > span) continue;
      turn++;
      if (o.slot < 0 && !(o.far >= best?.far)) best = o;
    }
    if (!turn) {
      if (target && ++idle > patience) forget();
      return;
    }
    idle = 0;
    if (!best) return;
    let slot = slots.indexOf(null);
    if (slot < 0) {
      const last = slots.reduce((p, o) => (o.far > p.far ? o : p));
      if (last.far < best.far + 8) return;
      slot = last.slot;
    }
    if (!studio) {
      const scene = new T.Scene(), sun = new T.DirectionalLight(0xfff4e2, 1.7);
      sun.position.set(-2, 5, 6);
      scene.add(new T.HemisphereLight(0xffffff, 0xb9a894, 2.1), sun);
      studio = { scene, camera: new T.OrthographicCamera() };
      gpu.domElement.addEventListener('webglcontextrestored', forget);
    }
    // Old graphics cards get half the size.
    wide ??= coarse || gpu.capabilities.maxTextureSize < rows * 512 ? 512 : 1024;
    tall = wide / 2;
    target ??= new T.WebGLRenderTarget(columns * wide, rows * tall, {
      minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, anisotropy: 1, scissorTest: true,
    });
    target.scissorTest = true;
    const old = gpu.getRenderTarget(), shadows = gpu.shadowMap.autoUpdate, alpha = gpu.getClearAlpha(), clear = gpu.getClearColor(new T.Color());
    gpu.shadowMap.autoUpdate = false;
    gpu.setClearColor(0, 0);
    try {
      if (slots[slot]) mark(slots[slot], -1);
      photograph(gpu, best, slot);
      // While the shaders are being prepared nothing is drawn.
      if (!gpu.asking) mark(best, slot);
    } finally {
      gpu.setClearColor(clear, alpha);
      gpu.setRenderTarget(old);
      gpu.shadowMap.autoUpdate = shadows;
    }
    uniforms.shopRooms.value = target.texture;
  }
  return { material, add, bake, bays, slots, get ready() { return turn > 0 && !bays.some((o) => o.far < span && o.slot < 0 && slots.includes(null)); }, get target() { return target; } };
}
