import * as T from 'three';
import { box, gaze, shared } from './facades.js';
import { furnish, groundRoom, shops } from './shops.js';
import { assembly, floors, furnisher, look, palettes } from './shop-rooms.js';

// What is seen through the glass of a shop is a photograph of its own room. Each
// shop is built once, off the screen, and taken from four sides: what stands
// near the window, what stands further in, and what lines the walls. The shader
// puts the pictures at their depth and draws the floor, walls and ceiling.
const { PI } = Math;
const cells = [...shops, 'lobby', 'depot'];
const W = 9.5, D = 11, H = 3.2, split = -4;
const columns = 4, rows = 9;
// Place of each picture in its cell: left, bottom, width and height.
const views = {
  near: [0, 0.5, 1, 0.5], back: [0, 0, 0.5, 0.5], left: [0.5, 0, 0.25, 0.5], right: [0.75, 0, 0.25, 0.5],
};

export function shopGlass() {
  const coarse = matchMedia('(pointer: coarse)').matches;
  let wide, tall;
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
  const uniforms = { ...shared, shopRooms: { value: null }, shopShell: { value: shell }, shopReady: { value: 0 } };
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
      uniform sampler2D shopRooms,shopShell;uniform float shopReady;
      ` +
      box.replace('uniform sampler2D roomArt,grime;', '') +
      `
      vec4 photo(vec4 view,vec2 q,float cell,float lod){
        q=clamp(q,vec2(.006,.012),vec2(.994,.988));
        vec2 at=vec2(mod(cell,${columns}.),floor(cell/${columns}.))+view.xy+q*view.zw;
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
          float cell=floor(vRoom.w+.5),wide=vRoom.z;
          vec2 from=vRoom.xy,area=vec2(wide,${H.toFixed(1)});
          float t=roomHit(from,slant,vec2(0.),area-vec2(0.,.05),${D.toFixed(1)},way);
          vec3 hit=vec3(from+slant*t,t),shopLight;
          float lod=clamp(log2(gazeRange*${coarse ? '.05' : '.09'}),0.,3.5);
          float low=step(hit.y,1.);
          if(t>=${D.toFixed(1)}-.001)shopLight=.5*mix(shade(cell,0.),shade(cell,1.),low)*(.72+.12*hit.y);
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
            if(shopReady>0.){
              float along=hit.z/${D.toFixed(1)};
              vec4 lined=slant.x<0.?photo(${rect(views.left)},vec2(along,hit.y/area.y),cell,lod):photo(${rect(views.right)},vec2(1.-along,hit.y/area.y),cell,lod);
              shopLight=mix(shopLight,lined.rgb*.85,lined.a);
            }
          }
          shopLight*=mix(1.,.6,smoothstep(2.,${D.toFixed(1)},hit.z));
          if(shopReady>0.){
            if(t>5.8){
              vec4 back=photo(${rect(views.back)},(from+slant*5.8)/area,cell,lod);
              shopLight=mix(shopLight,back.rgb*.82,back.a);
            }
            if(t>1.5){
              vec4 near=photo(${rect(views.near)},(from+slant*1.5)/area,cell,lod);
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
  let studio, target, next = 0;
  function photograph(gpu, cell, index) {
    const items = typeof cell === 'string' ? groundRoom(cell, W) : furnish(cell.type, W, D, cell.flip);
    const groups = {};
    const sets = Object.fromEntries(['near', 'back'].flatMap((depth) => ['left', 'mid', 'right'].map((side) => [depth + side, assembly(paints)])));
    let put;
    const draw = furnisher((...piece) => put(...piece), paletteOf(cell), index + 1);
    for (const o of items) {
      const lined = o.turn % 2 && Math.abs(o.x) + o.w / 2 > W / 2 - 0.6;
      put = sets[(o.z > split ? 'near' : 'back') + (lined ? (o.x < 0 ? 'left' : 'right') : 'mid')].put;
      draw(o);
    }
    for (const [key, set] of Object.entries(sets)) {
      studio.scene.add((groups[key] = new T.Group()));
      set.build(groups[key]);
    }
    const { camera } = studio, column = index % columns, row = Math.floor(index / columns);
    for (const [view, [x, y, w, h]] of Object.entries(views)) {
      for (const [key, group] of Object.entries(groups)) group.visible = view === 'near' || view === 'back' ? key.startsWith(view) : key.endsWith(view);
      const front = view === 'near' || view === 'back', half = front ? W / 2 : D / 2;
      Object.assign(camera, { left: -half, right: half, top: H / 2, bottom: -H / 2, near: 0.01, far: 14 });
      camera.position.set(0, H / 2, front ? 0.5 : -D / 2);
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
  // One shop per frame, once, and again if the browser takes the memory back.
  function bake(gpu) {
    if (next >= cells.length) return;
    if (!studio) {
      const scene = new T.Scene(), sun = new T.DirectionalLight(0xfff4e2, 1.7);
      sun.position.set(-2, 5, 6);
      scene.add(new T.HemisphereLight(0xffffff, 0xb9a894, 2.1), sun);
      studio = { scene, camera: new T.OrthographicCamera() };
      gpu.domElement.addEventListener('webglcontextrestored', () => ((next = 0), (uniforms.shopReady.value = 0)));
    }
    // Phones and old graphics cards get half the size.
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
      // The smaller copies for the distance are made with the last picture.
      target.texture.generateMipmaps = next === cells.length - 1;
      photograph(gpu, cells[next], next);
      next++;
    } finally {
      gpu.setClearColor(clear, alpha);
      gpu.setRenderTarget(old);
      gpu.shadowMap.autoUpdate = shadows;
    }
    if (next < cells.length) return;
    uniforms.shopRooms.value = target.texture;
    uniforms.shopReady.value = 1;
  }
  return { material, bake, get ready() { return !!uniforms.shopReady.value; }, get target() { return target; } };
}
