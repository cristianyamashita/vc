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
export const shared = { roomPower: detail, roomReach: reach, grime };

// The line of sight measured along the face, up and into the building.
export const gaze = `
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

export const box = `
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
// "span" is how many bays share one room, "wide" is the width of a bay and
// "lamps" holds the light of each.
export function windows(shader, { canvas, open, span, wide = bay, lamps, jamb }) {
  art ??= roomArt(canvas);
  Object.assign(shader.uniforms, shared, {
    roomArt: { value: art },
    roomLamps: { value: lamps },
    windowOpen: { value: new T.Vector4(...open) },
    windowJamb: { value: new T.Color(jamb) },
    roomSpan: { value: span },
    bayMetres: { value: new T.Vector2(wide, bay) },
  });
  shader.vertexShader =
    'attribute vec4 plot;attribute vec3 tone,glaze;varying vec3 vGaze,vTone,vGlaze;varying vec4 vPlot;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      ${gaze}
      // Metres above the base and below the roof, and two numbers per building.
      // The numbers are whole 512ths, so rounding gives every pixel the same seed.
      vPlot=plot;
      vTone=tone;
      vGlaze=glaze;`,
    );
  shader.fragmentShader =
    `varying vec4 vPlot;varying vec3 vTone,vGlaze;uniform vec2 bayMetres;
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
          vec2 set=spot+slant*nearby*.2/bayMetres;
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
        // Sills, frames and panels keep their own colour, the wall takes the tone.
        float painted=max(jamb,smoothstep(.6,.9,sampledDiffuseColor.a));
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
          vec2 size=vec2(roomSpan,1.)*bayMetres;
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
        diffuseColor.rgb*=mix(aged*mix(vec3(1.),vTone,painted),vGlaze,pane);`,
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
