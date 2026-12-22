import * as T from 'three';
import { random, TAU } from './world.js';
import { detail } from './relief.js';
import { grime } from './grime.js';

// Depth behind the flat fronts of the buildings. The shader follows the line
// of sight through the glass into a box with a back wall, furniture and a
// ceiling light, so a whole tower stays a single box. Far away, and in the Low
// preset, the drawn windows are shown instead.
const reach = { value: matchMedia('(pointer: coarse)').matches ? 55 : 120 };
const bay = 3.6; // metres, both ways
const shared = { roomPower: detail, roomReach: reach, grime };

// The line of sight measured along the face, up and into the building.
const gaze = `
  vec4 facadePoint=vec4(position,1.);
  vec3 facadeSide=normal;
  #ifdef USE_INSTANCING
    facadePoint=instanceMatrix*facadePoint;
    facadeSide=mat3(instanceMatrix)*normal;
  #endif
  facadePoint=modelMatrix*facadePoint;
  facadeSide=normalize(mat3(modelMatrix)*facadeSide);
  vec3 facadeLine=facadePoint.xyz-cameraPosition;
  vGaze=vec3(dot(facadeLine,cross(vec3(0.,1.,0.),facadeSide)),facadeLine.y,-dot(facadeLine,facadeSide));`;

const box = `
  uniform float roomPower,roomReach;
  uniform sampler2D roomArt,grime;
  varying vec3 vGaze;
  float plotHash(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.1097,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  // Distance along the way in to the first wall, floor or ceiling.
  float roomHit(vec2 at,vec2 slope,vec2 low,vec2 high,float depth,out vec2 side){
    vec2 wall=mix(low,high,step(0.,slope));
    side=(wall-at)/(abs(slope)+1e-5)*sign(slope+1e-6);
    // The frame reaches past the room, where the distance would be negative and
    // the daylight, an exponential of it, would explode.
    return clamp(min(side.x,side.y),0.,depth);
  }
`;
// A room of 3.6 m bays seen from its window, with the light of the lamp on.
const furnished = `
  vec3 furnished(vec2 from,vec2 slant,vec2 low,vec2 high,float seed,float range,out float back){
    float pick=fract(seed*7.31),third=fract(seed*31.7),deep=3.4+1.8*pick,tall=high.y-low.y;
    vec2 way;
    float t=roomHit(from,slant,low,high,deep,way);
    vec3 hit=vec3(from+slant*t,t),inside;
    back=t;
    float lod=clamp(log2(range*.055),0.,4.),kind=floor(seed*7.99);
    if(t>=deep-.001){
      vec2 q=vec2(fract(hit.x/${bay.toFixed(1)}),(hit.y-low.y)/tall);
      inside=textureLod(roomArt,(vec2(mod(kind,4.),3.-floor(kind/4.))+clamp(q,.01,.99))/4.,lod).rgb;
    }else if(way.y<way.x){
      if(slant.y>0.){
        // Ceiling with a light panel
        vec2 lamp=abs(vec2(fract(hit.x/${bay.toFixed(1)})-.5,hit.z-1.6));
        inside=vec3(.72)+1.4*(1.-smoothstep(.14,.17,lamp.x))*(1.-smoothstep(.5,.56,lamp.y));
      }else inside=mix(vec3(.3,.19,.11),vec3(.2,.23,.25),step(.45,third));
    }else inside=.8*mix(vec3(.66,.6,.5),vec3(.5,.57,.6),step(.5,pick));
    // Corners receive less light than the middle of the room.
    inside*=mix(.55,1.,smoothstep(0.,.9,t))*mix(1.,.72,smoothstep(1.5,deep,t));
    // Furniture in the middle of the room
    float stand=.8+1.1*third;
    vec2 q=vec2(from.x+slant.x*stand,(from.y+slant.y*stand-low.y)/tall);
    if(t>stand&&q.y>0.&&q.y<1.){
      float which=floor(fract(seed*53.7)*7.99);
      vec4 piece=textureLod(roomArt,(vec2(mod(which,4.),1.-floor(which/4.))+clamp(vec2(fract(q.x/${bay.toFixed(1)}),q.y),.01,.99))/4.,lod);
      inside=mix(inside,piece.rgb/max(piece.a,.2),smoothstep(.3,.7,piece.a));
    }
    return inside;
  }
`;

// Eight back walls, and eight pieces of furniture that stand in front of them.
function roomArt(canvas) {
  return canvas(1024, 1024, (c) => {
    const rng = random(4117), S = 256;
    const at = (n, draw) => {
      c.save();
      c.beginPath();
      c.rect((n % 4) * S, Math.floor(n / 4) * S, S, S);
      c.clip();
      c.translate((n % 4) * S, Math.floor(n / 4) * S);
      draw();
      c.restore();
    };
    const box = (color, x, y, w, h) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const books = (x, y, w, h) => {
      for (let u = x; u < x + w - 6; ) {
        const wide = 4 + rng() * 6;
        const high = h * (0.6 + 0.35 * rng());
        box(['#9d4a38', '#c2a469', '#46615c', '#d9b25c', '#e4d9bd', '#7c5b43', '#3f5470'][Math.floor(rng() * 7)], u, y + h - high, wide, high);
        u += wide + 1;
      }
    };
    const frame = (x, y, w, h, color) => {
      box('#3a3532', x, y, w, h);
      box('#ece6da', x + 3, y + 3, w - 6, h - 6);
      box(color, x + 9, y + 9, w - 18, h - 18);
    };
    const walls = ['#d8cfc0', '#c3ccd0', '#cfd3c0', '#dcc4ae', '#cbc6cf', '#d9d6cd', '#b9c7c6', '#d6c9a8'];
    for (let n = 0; n < 8; n++)
      at(n, () => {
        const light = c.createLinearGradient(0, 0, 0, S);
        light.addColorStop(0, walls[n]);
        light.addColorStop(1, '#8d8478');
        c.fillStyle = light;
        c.fillRect(0, 0, S, S);
        box('#f0ebe0', 0, S - 11, S, 11);
        if (n === 0 || n === 5) {
          box('#6b4a34', 34, 52, 188, 196);
          for (let y = 58; y < 240; y += 45) {
            box('#4a3225', 40, y, 176, 40);
            books(42, y, 172, 38);
          }
        } else if (n === 1) {
          box('#6f7d85', 22, 92, 84, 156);
          for (let y = 98; y < 240; y += 37) box('#8f9ca3', 26, y, 76, 32), box('#4c585f', 56, y + 12, 16, 4);
          frame(138, 66, 88, 62, '#5e8394');
        } else if (n === 2) {
          box('#6d4c36', 92, 62, 78, 186);
          box('#825c42', 99, 69, 64, 179);
          box('#d9b978', 150, 158, 6, 12);
          frame(26, 74, 44, 56, '#b1764b');
        } else if (n === 3) {
          frame(38, 58, 76, 92, '#a65640');
          frame(134, 78, 82, 60, '#4d7280');
        } else if (n === 4) {
          // Kitchen
          box('#e6e2d8', 12, 34, 232, 62);
          for (let x = 12; x < 244; x += 58) box('#a7a095', x, 34, 2, 62), box('#a7a095', x + 47, 84, 6, 3);
          box('#7f8a86', 12, 146, 232, 102);
          box('#2f3437', 12, 141, 232, 8);
          box('#22272a', 128, 156, 52, 56);
        } else if (n === 6) {
          box('#ffffff', 40, 60, 176, 84);
          box('#2f6f77', 58, 78, 58, 5);
          box('#c4564a', 58, 92, 92, 5);
          box('#55585a', 58, 106, 74, 5);
        } else {
          // Panelling with a wall lamp
          for (let x = 20; x < 236; x += 54) {
            box('#00000022', x, 130, 46, 104);
            box('#ffffff30', x + 3, 133, 40, 98);
          }
          box('#ffe9bb', 118, 60, 20, 28);
        }
      });
    const plant = (x, y, r) => {
      box('#a9674a', x - r * 0.45, y - r * 0.1, r * 0.9, r * 0.9);
      for (let i = 0; i < 26; i++) {
        c.fillStyle = ['#3f6b3e', '#5a8a4c', '#2f5535'][i % 3];
        c.beginPath();
        c.ellipse(x + (rng() - 0.5) * r * 1.7, y - rng() * r * 2.1, r * 0.32, r * 0.16, rng() * TAU, 0, TAU);
        c.fill();
      }
    };
    const desk = (x, w, wood) => {
      box(wood, x, 172, w, 8);
      box('#3d4144', x + 6, 180, 5, 76);
      box('#3d4144', x + w - 11, 180, 5, 76);
    };
    const screen = (x) => {
      box('#1d2327', x, 126, 56, 36);
      box('#7fb0c2', x + 3, 129, 50, 30);
      box('#1d2327', x + 25, 162, 6, 10);
    };
    const chair = (x) => {
      box('#33424c', x, 140, 34, 48);
      box('#33424c', x - 4, 188, 42, 9);
      box('#22292e', x + 14, 197, 6, 59);
    };
    const pieces = [
      () => (desk(30, 150, '#b58b5c'), screen(78), chair(190)),
      () => (box('#5d7f86', 24, 176, 190, 60), box('#6d939a', 24, 142, 190, 40), box('#43606a', 14, 160, 22, 78), box('#43606a', 204, 160, 22, 78), box('#e0b45c', 60, 156, 34, 24)),
      () => (plant(60, 196, 40), desk(118, 118, '#7a5a42')),
      () => {
        // Table and lamp
        desk(60, 130, '#94643f');
        box('#22272b', 124, 0, 2, 74);
        c.fillStyle = '#f5c777';
        c.beginPath();
        c.arc(125, 88, 24, Math.PI, TAU);
        c.fill();
      },
      () => (desk(8, 110, '#c9c4ba'), desk(136, 112, '#c9c4ba'), screen(34), screen(164), chair(96)),
      () => (box('#a45743', 40, 168, 80, 68), box('#b96a54', 40, 132, 80, 44), plant(188, 204, 34)),
      () => {
        // Somebody at the window
        c.fillStyle = '#39424f';
        c.beginPath();
        c.roundRect(104, 124, 46, 90, 16);
        c.fill();
        box('#2a2f38', 110, 200, 34, 56);
        c.fillStyle = '#b98360';
        c.beginPath();
        c.arc(127, 104, 16, 0, TAU);
        c.fill();
        c.fillStyle = '#2c2320';
        c.beginPath();
        c.arc(127, 99, 17, Math.PI, TAU);
        c.fill();
      },
      () => (box('#cfc7b8', 20, 200, 216, 40), box('#e8e2d5', 20, 178, 216, 26), box('#7d5b45', 12, 150, 8, 100), box('#93a7ad', 150, 166, 70, 20)),
    ];
    pieces.forEach((draw, n) => at(8 + n, draw));
  });
}

let art;
// "open" is the glazed part of a bay: left, right, bottom and top, from 0 to 1.
// "span" is how many bays share one room, and "lamps" holds the light of each.
export function windows(shader, { canvas, open, span, lamps, jamb }) {
  art ??= roomArt(canvas);
  Object.assign(shader.uniforms, shared, {
    roomArt: { value: art },
    roomLamps: { value: lamps },
    windowOpen: { value: new T.Vector4(...open) },
    windowJamb: { value: new T.Color(jamb) },
    roomSpan: { value: span },
  });
  shader.vertexShader =
    'varying vec3 vGaze;varying vec4 vPlot;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      ${gaze}
      #ifdef USE_INSTANCING
        // Metres above the base and below the roof, and two numbers per building.
        // The numbers are whole 512ths, so rounding gives every pixel the same seed.
        float tall=length(instanceMatrix[1].xyz);
        vec2 plot=floor(fract(abs(instanceMatrix[3].xz)*vec2(.1371,.2713)+instanceMatrix[3].zx*.0173)*512.)/512.;
        vPlot=vec4((position.y+.5)*tall,(.5-position.y)*tall,plot);
      #endif`,
    );
  shader.fragmentShader =
    `varying vec4 vPlot;
    uniform vec4 windowOpen;uniform vec3 windowJamb;uniform float roomSpan;uniform sampler2D roomLamps;
    ` +
    box +
    furnished +
    shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
        vec2 wallUv=vMapUv,wallDx=dFdx(vMapUv),wallDy=dFdy(vMapUv);
        float gazeRange=length(vGaze);
        float nearby=vGaze.z>.01?roomPower*(1.-smoothstep(roomReach*.65,roomReach,gazeRange)):0.;
        vec2 slant=vGaze.xy/max(vGaze.z,.02);
        vec2 spot=fract(vMapUv*4.),tile=floor(vMapUv*4.);
        float jamb=0.,cover=1.;
        bool glazed=spot.x>windowOpen.x&&spot.x<windowOpen.y&&spot.y>windowOpen.z&&spot.y<windowOpen.w;
        if(nearby>0.&&glazed){
          // The frame sits 20 cm behind the wall.
          vec2 set=spot+slant*nearby*.2/${bay.toFixed(1)};
          vec4 past=vec4(windowOpen.x-set.x,set.x-windowOpen.y,windowOpen.z-set.y,set.y-windowOpen.w);
          if(windowOpen.x<=0.)past.xy=vec2(-1.);
          float most=max(max(past.x,past.y),max(past.z,past.w));
          if(most>0.){
            jamb=1.;
            cover=most==past.w?.3:most==past.z?.92:.55;
          }else{
            wallUv=(tile+set)/4.;
            // Shade under the lintel and beside the reveals.
            cover=mix(1.,mix(.42,1.,smoothstep(0.,.13,windowOpen.w-set.y)),nearby);
            if(windowOpen.x>0.)cover*=mix(1.,mix(.72,1.,smoothstep(0.,.035,min(set.x-windowOpen.x,windowOpen.y-set.x))),nearby);
          }
        }
        vec4 sampledDiffuseColor=textureGrad(map,wallUv,wallDx,wallDy);
        diffuseColor*=sampledDiffuseColor;
        if(jamb>0.)diffuseColor.rgb=windowJamb;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
        #include <roughnessmap_fragment>
        float pane=textureGrad(emissiveMap,wallUv,wallDx,wallDy).a*(1.-jamb);
        roughnessFactor=mix(.82,.16,pane);
        float bay=fract(sin(dot(floor(vMapUv*4.),vec2(19.241,83.432)))*915.72);
        vec3 roomGlow=vec3(0.);
        vec3 paneColor=diffuseColor.rgb*(.48+.38*bay);
        if(nearby>0.&&pane>.02){
          vec2 size=vec2(roomSpan,1.)*${bay.toFixed(1)};
          vec2 grid=wallUv*4./vec2(roomSpan,1.);
          vec2 room=floor(grid),from=fract(grid)*size;
          float seed=plotHash(room+floor(vPlot.zw*512.+.5)),pick=fract(seed*7.31),third=fract(seed*31.7),back;
          vec3 inside=furnished(from,slant,vec2(0.,.2),vec2(size.x,3.3),seed,gazeRange,back);
          // Blinds and curtains hang right behind the glass.
          vec2 cloth=from/size;
          float pleat=.82+.18*sin(from.x*46.);
          float drawn=third<.34?.06+.17*pick:0.;
          float hung=max(step(cloth.x,drawn),step(1.-drawn,cloth.x));
          float down=pick>.55?.86-(.08+.5*fract(seed*91.3)):2.;
          float slats=.78+.22*step(.35,fract(from.y*13.));
          float shut=max(hung,step(down,cloth.y));
          vec3 textile=mix(vec3(.62,.58,.5)*pleat,vec3(.68,.67,.62)*slats,step(down,cloth.y));
          vec3 lamp=textureLod(roomLamps,(room*vec2(roomSpan,1.)+.5)/4.,0.).rgb;
          roomGlow=mix(inside*lamp*.5,textile*lamp*.3,shut);
          // Daylight fades with the distance from the window.
          vec3 daylight=mix(inside*(.1+.42*exp(-.5*back)),textile*.5,shut);
          paneColor=mix(paneColor,daylight*cover,nearby);
        }
        else paneColor*=cover;
        diffuseColor.rgb=mix(diffuseColor.rgb*cover,paneColor,pane);
        // No two buildings age the same way: hue, soot at the street, streaks
        // below the roof and rain marks under the sills.
        vec3 aged=mix(vec3(.9,.94,1.),vec3(1.06,1.,.92),vPlot.z)*mix(.84,1.07,vPlot.w);
        if(roomPower>0.){
          vec2 flow=vec2(vRelief.x*.115+vPlot.z,vRelief.y*.021+vPlot.w);
          float drip=texture2D(grime,flow).g,blot=texture2D(grime,vRelief*.043+vPlot.wz).r;
          float below=(windowOpen.z-spot.y)*${bay.toFixed(1)};
          float edge=windowOpen.x>0.?min(abs(spot.x-windowOpen.x),abs(spot.x-windowOpen.y)):.06;
          // Strongest at the ends of the sill, where the water runs off.
          float marks=below>0.?exp(-below*1.1)*(.4+.6*exp(-edge*16.)):0.;
          float wet=marks*smoothstep(.42,.85,drip)+.9*exp(-vPlot.y*.3)*smoothstep(.45,.8,drip);
          float soot=.55*exp(-vPlot.x*.6)*(.4+blot);
          float dirt=clamp(wet*.8+soot+.3*smoothstep(.55,.95,blot),0.,.78);
          aged*=mix(vec3(1.),vec3(.52,.5,.47),dirt*roomPower*(1.-jamb));
        }
        diffuseColor.rgb*=mix(aged,vec3(1.),pane);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `
        vec4 emissiveColor=textureGrad(emissiveMap,wallUv,wallDx,wallDy);
        totalEmissiveRadiance*=mix(emissiveColor.rgb*(1.-jamb),roomGlow,pane*nearby);`,
      );
}

// The windows of the houses. Their curtains, blinds and bars stay as drawn and
// the room shows between them. "n" is which of the three drawings it is.
export function homeWindow(material, { canvas, n }) {
  material.customProgramCacheKey = () => 'home-window';
  material.onBeforeCompile = (shader) => {
    art ??= roomArt(canvas);
    Object.assign(shader.uniforms, shared, { roomArt: { value: art }, homeKind: { value: n } });
    shader.vertexShader =
      'varying vec3 vGaze;varying vec4 vPlot;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        ${gaze}
        vPlot=vec4(1.);
        #ifdef USE_INSTANCING
          float wide=length(instanceMatrix[abs(normal.x)>.5?2:0].xyz);
          vPlot=vec4(wide,length(instanceMatrix[1].xyz),floor(fract(abs(instanceMatrix[3].xz)*.1371+instanceMatrix[3].y*.271+normal.xz*.37)*512.)/512.);
        #endif`,
      );
    shader.fragmentShader =
      'varying vec4 vPlot;uniform float homeKind;\n' +
      box +
      furnished +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
          #include <map_fragment>
          float gazeRange=length(vGaze);
          float nearby=vGaze.z>.01?roomPower*(1.-smoothstep(roomReach*.65,roomReach,gazeRange)):0.;
          vec3 homeLight=vec3(0.);
          float clear=0.;
          if(nearby>0.){
            vec2 px=vec2(vMapUv.x*512.,(1.-vMapUv.y)*256.);
            clear=step(66.+36.*homeKind,px.x)*step(px.x,445.-22.*homeKind)*step(6.,mod(px.x,128.));
            float blind=18.+mod(floor(px.x/128.)+homeKind,3.)*21.;
            clear*=1.-.7*step(px.y,blind)*step(mod(px.y,6.),4.);
            clear*=nearby;
            // The window is cut out of a room 2.6 m high.
            float under=max(.1,(2.55-vPlot.y)*.72);
            vec2 slant=vGaze.xy/max(vGaze.z,.02);
            float back;
            homeLight=furnished(vMapUv*vPlot.xy,slant,vec2(-.4,-under),vec2(vPlot.x+.4,max(vPlot.y+.2,2.6-under)),plotHash(floor(vPlot.zw*512.+.5)),gazeRange,back);
            diffuseColor.rgb=mix(diffuseColor.rgb,homeLight*(.1+.4*exp(-.5*back)),clear);
          }`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
          vec4 emissiveColor=texture2D(emissiveMap,vEmissiveMapUv);
          totalEmissiveRadiance*=mix(emissiveColor.rgb,homeLight*1.2,clear);`,
        );
  };
  return material;
}

// What each kind of shop keeps behind its window, in the order of the brands:
// the back wall above and what stands in front of it below.
function stock(canvas, kind, tint) {
  return canvas(1024, 1024, (c) => {
    const rng = random(5200 + kind * 91);
    const box = (color, x, y, w, h) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const blob = (color, x, y, rx, ry = rx) => {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, TAU);
      c.fill();
    };
    const pick = (list) => list[Math.floor(rng() * list.length)];
    const rows = (x, w, top, count, step, item) => {
      box('#5b4433', x - 6, top - 12, w + 12, count * step + 12);
      for (let k = 0; k < count; k++) {
        const y = top + k * step;
        box('#3d2d23', x, y, w, step - 8);
        for (let u = x + 4; u < x + w - 14; ) u += item(u, y + step - 8);
        box('#8a6748', x - 6, y + step - 9, w + 12, 8);
      }
    };
    const wall = c.createLinearGradient(0, 0, 0, 512);
    wall.addColorStop(0, ['#a98d6d', '#b9bfa5', '#b8b1a0', '#d6d2c8', '#b9b4a6', '#c3c0b4', '#b8946b', '#b6bac4'][kind]);
    wall.addColorStop(1, '#6d6257');
    c.fillStyle = wall;
    c.fillRect(0, 0, 1024, 512);
    const goods = (colors, low, high) => (x, y) => {
      const w = 12 + rng() * 14, h = low + rng() * high;
      box(pick(colors), x, y - h, w, h);
      return w + 3;
    };
    const flower = (x, y, r) => {
      for (let i = 0; i < 18; i++)
        blob(i % 3 ? pick(['#d86f7f', '#e8b64f', '#eee4dc', '#b56aa0', '#d6573f']) : '#4c7a45', x + (rng() - 0.5) * r * 2, y - rng() * r * 1.6, r * 0.24);
    };
    if (kind === 0) {
      box('#1f2624', 330, 60, 364, 120);
      for (let y = 80; y < 170; y += 20) box('#e9dfc8', 356, y, 90 + rng() * 60, 5), box('#e9dfc8', 540, y, 70 + rng() * 60, 5);
      rows(60, 220, 90, 3, 62, goods(['#e8e1d2', '#c2542f', '#4b6660', '#d3a45a'], 14, 26));
      rows(744, 220, 90, 3, 62, goods(['#7b4a2c', '#b98a4e', '#2f3d3a', '#ded3bd'], 18, 24));
      box('#5a3a28', 40, 330, 944, 182);
      box('#d9c4a0', 30, 318, 964, 14);
      box('#b9c0c2', 420, 244, 150, 74);
      box('#2a2f31', 436, 262, 118, 26);
    } else if (kind === 1) {
      rows(40, 420, 120, 4, 92, (x, y) => (box('#b4694a', x, y - 22, 30, 22), flower(x + 15, y - 24, 22), 44));
      rows(560, 420, 120, 4, 92, (x, y) => (box('#d8d2c4', x, y - 22, 26, 22), flower(x + 13, y - 24, 20), 40));
    } else if (kind === 2 || kind === 4) {
      const packs = kind === 2 ? ['#d3a23f', '#7d9c4e', '#b9492f', '#e6dcc0', '#5d7f5a'] : ['#2f6f9f', '#d8c13f', '#c33e30', '#e8e6df', '#4a8f6b', '#7e5a96'];
      for (const x of [30, 366, 702]) rows(x, 290, 84, 5, 84, goods(packs, 26, 40));
    } else if (kind === 3) {
      for (const [x, y, w, h, a, b] of [[70, 110, 210, 250, '#c2593f', '#e6b35c'], [360, 90, 300, 210, '#3f6d86', '#dfe6e0'], [742, 120, 220, 240, '#4d5a45', '#d9a15a']]) {
        box('#2f2b29', x, y, w, h);
        box('#f3efe6', x + 9, y + 9, w - 18, h - 18);
        box(a, x + 28, y + 28, w - 56, h - 56);
        blob(b, x + w * 0.56, y + h * 0.5, w * 0.17);
        box('#ffffff30', x + 28, y + h * 0.6, w - 56, 10);
      }
    } else if (kind === 5) {
      rows(60, 380, 110, 3, 104, (x, y) => (blob(pick(['#c4694a', '#e2d8c4', '#476a70', '#caa14d']), x + 20, y - 26, 16, 26), 52));
      for (const x of [560, 700, 840]) box('#2b2b2b', x, 0, 4, 90), blob('#f2cd86', x + 2, 116, 40, 26);
      box('#7a5a44', 540, 330, 400, 22);
    } else if (kind === 6) {
      rows(50, 440, 100, 4, 84, (x, y) => (blob(pick(['#c98a45', '#dba860', '#a96a33']), x + 20, y - 13, 20, 13), 44));
      rows(560, 410, 100, 2, 84, (x, y) => (blob(pick(['#c98a45', '#e3bd7c']), x + 13, y - 24, 9, 26), 26));
      box('#5a3a28', 540, 330, 460, 182);
      box('#e2cfa8', 530, 316, 480, 16);
    } else
      for (const x of [50, 380, 710]) {
        box('#4a4d55', x, 120, 260, 8);
        box('#4a4d55', x, 120, 6, 330);
        box('#4a4d55', x + 254, 120, 6, 330);
        for (let u = x + 14; u < x + 240; u += 17) box(pick(['#33466b', '#c9b79a', '#7f8c8a', '#a34a3c', '#e4e0d6', '#23262e']), u, 130, 14, 130 + rng() * 90);
      }
    c.save();
    c.translate(0, 512);
    const table = (x) => (box('#c79c66', x, 330, 130, 11), box('#2a2f33', x + 60, 341, 9, 160), box('#2a2f33', x + 34, 496, 62, 10));
    const stool = (x) => (box('#8c5a38', x, 392, 48, 10), box('#2a2f33', x + 21, 402, 6, 104));
    const person = (x, shirt, skin) => {
      c.fillStyle = shirt;
      c.beginPath();
      c.roundRect(x - 30, 210, 60, 160, 20);
      c.fill();
      box('#2c3440', x - 24, 350, 20, 156);
      box('#2c3440', x + 4, 350, 20, 156);
      blob(skin, x, 182, 19, 25);
      c.fillStyle = '#2b211d';
      c.beginPath();
      c.arc(x, 176, 21, Math.PI, TAU);
      c.fill();
    };
    if (kind === 0) {
      for (const x of [90, 420, 760]) table(x), stool(x - 58), stool(x + 142), box('#f1ece0', x + 40, 310, 20, 20);
      person(300, '#6b7f73', '#c08a63');
    } else if (kind === 1)
      for (let x = 60; x < 1000; x += 130) (box('#7c8a8d', x, 400, 78, 106), flower(x + 39, 398, 52));
    else if (kind === 2)
      for (let x = 40; x < 980; x += 190) {
        box('#a57a4b', x, 360, 160, 146);
        for (let i = 0; i < 40; i++) blob(pick([['#d8772f', '#e29a3a'], ['#b8372c', '#cf5a3f'], ['#6f9a3f', '#8db552']][(x / 190) % 3 | 0]), x + 12 + rng() * 136, 358 - rng() * 26, 13);
      }
    else if (kind === 3) {
      box('#eeeae2', 180, 330, 110, 176);
      blob('#3f474c', 235, 276, 34, 54);
      box('#eeeae2', 690, 360, 120, 146);
      box('#b0563c', 722, 250, 56, 110);
      person(500, '#8c4a3c', '#e0ac85');
    } else if (kind === 4) {
      box('#8f9699', 120, 230, 330, 276);
      for (let y = 246; y < 480; y += 62) {
        box('#dfe2e0', 130, y, 310, 50);
        for (let x = 134; x < 426; x += 18) box(pick(['#c33e30', '#2f6f9f', '#d8c13f', '#4a8f6b']), x, y + 12, 14, 38);
      }
      box('#46525a', 640, 340, 260, 166);
      box('#1f2629', 700, 282, 70, 56);
      person(850, '#b94722', '#8b5a3c');
    } else if (kind === 5) {
      box('#b8674a', 130, 330, 220, 120);
      box('#c57a5c', 130, 260, 220, 90);
      box('#2b2b2b', 520, 180, 6, 326);
      blob('#f2cd86', 523, 170, 54, 40);
      table(700);
      blob('#476a70', 765, 304, 18, 30);
    } else if (kind === 6) {
      box('#6f4a31', 60, 330, 560, 176);
      box('#d8e4e6', 70, 270, 540, 64);
      for (let x = 90; x < 590; x += 40) blob(pick(['#d99a56', '#8b4a2c', '#ecd3a4', '#c4564a']), x, 318, 15, 12);
      person(330, '#efe9dc', '#a56a48');
      table(780);
    } else
      for (const [x, color] of [[180, '#33466b'], [430, '#a34a3c'], [820, '#c9b79a']]) {
        blob('#e9e2d6', x, 188, 17, 23);
        c.fillStyle = color;
        c.beginPath();
        c.roundRect(x - 36, 216, 72, 170, 16);
        c.fill();
        box('#565a62', x - 3, 386, 6, 116);
        box('#565a62', x - 34, 498, 68, 8);
      }
    c.restore();
    c.fillStyle = tint;
    c.fillRect(0, 0, 1024, 14);
  });
}

// Everything the drawn front leaves open: the panes and the glass of the door.
let pane;
const glass = (canvas) =>
  (pane ??= canvas(1024, 512, (c) => {
    const box = (color, x, y, w, h) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    box('#000', 0, 0, 1024, 512);
    box('#fff', 12, 124, 1000, 318);
    for (let x = 0; x < 1024; x += 128) box('#000', x, 115, 8, 372);
    box('#000', 383, 191, 260, 285);
    box('#fff', 401, 208, 105, 185);
    box('#fff', 519, 208, 105, 185);
    box('#000', 491, 277, 5, 91);
    box('#000', 526, 277, 5, 91);
  }));

export function shopWindow(material, { canvas, kind, tint }) {
  const uniforms = {
    ...shared,
    roomArt: { value: stock(canvas, kind, tint) },
    shopGlass: { value: glass(canvas) },
    shopTint: { value: new T.Color(tint) },
  };
  material.customProgramCacheKey = () => 'shop-window';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      'varying vec3 vGaze;varying vec4 vPlot;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        ${gaze}
        vPlot=vec4(1.,1.,step(.5,normal.z),0.);
        #ifdef USE_INSTANCING
          vPlot=vec4(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),step(.5,normal.z),fract(dot(instanceMatrix[3].xz,vec2(.137,.271))));
        #endif`,
      );
    shader.fragmentShader =
      `varying vec4 vPlot;
      uniform sampler2D shopGlass;uniform vec3 shopTint;
      ` +
      box +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
          #include <map_fragment>
          float gazeRange=length(vGaze);
          float nearby=vGaze.z>.01?roomPower*(1.-smoothstep(roomReach*.65,roomReach,gazeRange)):0.;
          float glassy=vPlot.z*texture2D(shopGlass,vMapUv).r;
          vec3 shopLight=vec3(0.);
          if(nearby>0.&&glassy>.01){
            vec2 slant=vGaze.xy/max(vGaze.z,.02),way;
            vec2 from=vMapUv*vPlot.xy;
            float deep=5.4;
            float t=roomHit(from,slant,vec2(.05,.14),vec2(vPlot.x-.05,3.32),deep,way);
            vec3 hit=vec3(from+slant*t,t);
            float lod=clamp(log2(gazeRange*.09),0.,4.);
            vec3 inside;
            if(t>=deep-.001)
              inside=textureLod(roomArt,vec2(hit.x/vPlot.x,.5+.5*clamp((hit.y-.14)/3.18,.005,.99)),lod).rgb;
            else if(way.y<way.x){
              if(slant.y>0.){
                vec2 lamp=abs(vec2(fract(hit.x/1.5)-.5,fract(hit.z/1.8)-.5));
                inside=vec3(.42,.4,.36)+1.1*(1.-smoothstep(.1,.13,lamp.x))*(1.-smoothstep(.3,.33,lamp.y));
              }else{
                vec2 plank=vec2(hit.x/.6,hit.z/.6);
                inside=vec3(.33,.24,.17)*(.8+.35*plotHash(floor(plank)));
              }
            }else{
              // Shelves on the side walls too
              inside=.8*textureLod(roomArt,vec2(.03+hit.z/vPlot.x,.5+.5*clamp((hit.y-.14)/3.18,.005,.99)),lod).rgb;
            }
            inside*=mix(1.,.62,smoothstep(1.,deep,hit.z))*mix(.6,1.,smoothstep(0.,.5,min(hit.y-.14,3.32-hit.y)+step(hit.z,deep-.01)*.2));
            // Tables, crates and people, a little further back in every other shop
            float stand=1.7+1.2*vPlot.w;
            vec2 q=vec2((from.x+slant.x*stand)/vPlot.x,(from.y+slant.y*stand-.14)/3.18);
            if(t>stand&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<.98){
              vec4 piece=textureLod(roomArt,vec2(q.x,q.y*.495),lod);
              inside=mix(inside,piece.rgb/max(piece.a,.2),smoothstep(.3,.7,piece.a));
            }
            shopLight=inside;
            diffuseColor.rgb=mix(diffuseColor.rgb,inside*(.16+.4*exp(-.45*hit.z)),glassy*nearby);
          }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          roughnessFactor=mix(.62,.12,glassy);`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
          vec4 emissiveColor=texture2D(emissiveMap,vEmissiveMapUv);
          totalEmissiveRadiance*=mix(emissiveColor.rgb,shopLight*.85,glassy*nearby);`,
        );
  };
  return material;
}
