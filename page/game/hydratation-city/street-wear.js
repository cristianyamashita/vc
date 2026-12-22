import * as T from 'three';
import { random, PI, TAU } from './world.js';
import { detail } from './relief.js';
import { grime } from './grime.js';

// The age of the streets: repairs, cracks and oil on the asphalt, chipped
// paint, joints between curb stones, and the iron covers. Repairs and cracks
// come from four drawn plots of 18 m. Each plot of the city turns one of them
// around, and nothing touches the border, so there are no seams.
const plot = 18;

function repairs(canvas) {
  // Red: cracks. Green: tone of a repair, half is none. Blue: tar on its edge.
  const map = canvas(2048, 2048, (c) => {
    const rng = random(90210), S = 1024, metre = S / plot;
    c.fillStyle = 'rgb(0,128,0)';
    c.fillRect(0, 0, 2048, 2048);
    const add = (draw) => {
      c.save();
      c.globalCompositeOperation = 'lighter';
      draw();
      c.restore();
    };
    for (let n = 0; n < 4; n++) {
      c.save();
      c.translate((n % 2) * S, Math.floor(n / 2) * S);
      const patch = (x, y, w, h, tone) => {
        c.fillStyle = `rgb(0,${tone},0)`;
        c.fillRect(x, y, w, h);
        add(() => {
          c.strokeStyle = 'rgb(0,0,235)';
          c.lineJoin = 'round';
          for (const wide of [2.5, 4.5]) {
            c.lineWidth = wide;
            c.globalAlpha = 0.6;
            c.beginPath();
            for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]])
              c.lineTo(x + u * w + (rng() - 0.5) * 3, y + v * h + (rng() - 0.5) * 3);
            c.stroke();
          }
        });
      };
      const count = [2, 1, 3, 1][n];
      for (let i = 0; i < count; i++) {
        const long = (1.6 + rng() * 4.4) * metre, short = (0.9 + rng() * 1.3) * metre;
        const [w, h] = rng() < 0.7 ? [long, short] : [short, long];
        patch(60 + rng() * (S - 120 - w), 60 + rng() * (S - 120 - h), w, h, rng() < 0.65 ? 70 + rng() * 26 : 158 + rng() * 22);
      }
      // A trench cut across the lanes
      if (n === 1) patch(0.3 * S, 50, 0.85 * metre, S - 100, 88);
      const crack = (x, y, dir, length, width, tar) => {
        for (let d = 0; d < length; d += 9) {
          const X = x + Math.cos(dir) * 9, Y = y + Math.sin(dir) * 9;
          if (X < 26 || Y < 26 || X > S - 26 || Y > S - 26) return;
          add(() => {
            c.strokeStyle = tar ? 'rgb(0,0,200)' : 'rgb(255,0,0)';
            c.lineWidth = tar ? 6 : width * (0.6 + rng() * 0.6);
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(X, Y);
            c.stroke();
          });
          [x, y] = [X, Y];
          dir += (rng() - 0.5) * 0.75;
          if (!tar && width > 1.6 && rng() < 0.07) crack(x, y, dir + (rng() < 0.5 ? 1 : -1) * (0.7 + rng() * 0.5), length * 0.3, width * 0.6);
        }
      };
      for (let i = 0; i < 4 + n; i++)
        crack(80 + rng() * (S - 160), 80 + rng() * (S - 160), rng() * TAU, (2 + rng() * 6) * metre, 1.4 + rng() * 1.6, i === 0);
      c.restore();
    }
  });
  map.colorSpace = T.NoColorSpace;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  return map;
}

// Streets carry how far each point is from the middle line, in lanes, and the
// width of a lane. Other roads do not have it and stay without tyre tracks.
export function wearAsphalt(asphalt, canvas) {
  const uniforms = { wearPower: detail, grime, wearMap: { value: repairs(canvas) } };
  const prepare = asphalt.onBeforeCompile;
  asphalt.onBeforeCompile = (shader) => {
    prepare(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      'attribute vec2 lane;varying vec2 vLane;varying vec3 wearPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvLane=lane;wearPoint=(modelMatrix*vec4(position,1.)).xyz;',
      );
    // Runs after the colour of the aggregate is known.
    shader.fragmentShader =
      `varying vec2 vLane;varying vec3 wearPoint;
      uniform float wearPower;uniform sampler2D wearMap,grime;
      float wearHash(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1031,.1097,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float wearSmooth=0.;
        // Only the streets of the city age. Tracks, runways and highways are looked after.
        float wearHere=wearPower*(1.-smoothstep(1330.,1360.,max(abs(wearPoint.x),abs(wearPoint.z))));
        float wearRange=length(vViewPosition);
        if(wearHere>0.){
          // Broad fading by the sun
          diffuseColor.rgb*=1.+wearHere*.22*(texture2D(grime,wearPoint.xz*.0061).r-.5);
          // One block in seven has a stretch laid again a few years ago, on one
          // or on both sides of the middle line. It is darker and has no scars.
          vec2 line=floor(wearPoint.xz/200.+.5),off2=wearPoint.xz-line*200.;
          bool east=abs(off2.y)<abs(off2.x);
          float along=east?wearPoint.x:wearPoint.z,across=east?off2.y:off2.x;
          float block=floor(along/200.);
          vec2 seed=vec2(block*7.+(east?3.:0.),(east?line.y:line.x)*5.+(east?11.:0.));
          float chance=wearHash(seed);
          if(chance<.15&&abs(across)<16.){
            float a=wearHash(seed+31.),b=wearHash(seed+57.),u=along-block*200.;
            float from=24.+50.*a,to=from+38.+62.*b;
            float side=b<.45?1.:step(0.,across*(a-.5));
            float edge=min(u-from,to-u),soft=.02+fwidth(u);
            float fresh=side*smoothstep(-soft,soft,edge)*wearHere;
            diffuseColor.rgb*=1.-.3*fresh;
            diffuseColor.rgb*=1.-.35*side*wearHere*(1.-smoothstep(.05,.05+soft,abs(edge)));
            wearHere*=1.-.85*fresh;
          }
        }
        if(wearHere>0.&&wearRange<170.){
          wearHere*=1.-smoothstep(110.,170.,wearRange);
          vec2 at=wearPoint.xz/${plot.toFixed(1)},id=floor(at),in_=fract(at);
          vec2 dx=dFdx(at)*.5,dy=dFdy(at)*.5;
          float h=wearHash(id),k=fract(h*17.3),m=fract(h*61.7);
          if(h<.72){
            if(k>.5)in_.x=1.-in_.x;
            if(m>.5)in_.y=1.-in_.y;
            vec2 slot=vec2(floor(fract(h*131.)*2.),floor(fract(h*257.)*2.));
            vec3 old=textureGrad(wearMap,(slot+in_)*.5,dx,dy).rgb;
            float tone=(old.g-.502)*1.9;
            diffuseColor.rgb*=1.+wearHere*tone*.8;
            diffuseColor.rgb*=1.-wearHere*.52*smoothstep(.12,.7,old.b);
            diffuseColor.rgb*=1.-wearHere*.52*smoothstep(.1,.75,old.r);
            wearSmooth=wearHere*smoothstep(.12,.7,old.b);
          }
          if(vLane.y>0.){
            float off=abs(fract(vLane.x)-.5)*vLane.y;
            float blot=texture2D(grime,wearPoint.xz*.037).r,drop=texture2D(grime,wearPoint.zx*.31).r;
            float tread=exp(-pow((off-.78)/.27,2.))*(.5+.9*blot);
            float drip=exp(-pow(off/.36,2.))*smoothstep(.35,.9,.5*blot+.6*drop);
            diffuseColor.rgb*=1.-wearHere*(.13*tread+.24*drip);
            wearSmooth=max(wearSmooth,.45*tread*wearHere);
          }
        }`,
      ).replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.84*roughnessFactor,wearSmooth);',
      );
  };
}

// The fourth channel of the vertex colour tells the paint apart: 1 is kept as
// it is, 0.5 is a curb stone and 0 is paint that the traffic wears off.
export function wearPaint(paint) {
  const uniforms = { wearPower: detail, grime };
  paint.customProgramCacheKey = () => 'worn-paint';
  paint.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      'varying vec3 wearPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nwearPoint=(modelMatrix*vec4(position,1.)).xyz;',
      );
    shader.fragmentShader =
      'varying vec3 wearPoint;uniform float wearPower;uniform sampler2D grime;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        if(wearPower>0.){
          if(vColor.a<.25){
            float fine=texture2D(grime,wearPoint.xz*.36).b,broad=texture2D(grime,wearPoint.zx*.029).r;
            float chip=smoothstep(.62,.78,fine*.62+broad*.5);
            diffuseColor.rgb*=1.02-.2*broad;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.192,.196),chip*.82*wearPower);
          }else if(vColor.a<.75){
            // One joint every 1.2 m
            float along=abs(fract(vMapUv.x*2.8/1.2)-.5);
            float joint=1.-smoothstep(.008,.008+fwidth(vMapUv.x)*2.4,.5-along);
            diffuseColor.rgb*=(1.-.6*joint*wearPower)*(1.08-.25*texture2D(grime,wearPoint.xz*.09).r);
          }
        }
        diffuseColor.a=1.;`,
      );
  };
}

// Iron covers, one quarter of the map each: sewer, gully, valve and telephone.
export function ironwork(canvas) {
  const map = canvas(512, 512, (c) => {
    const rng = random(777), S = 256;
    const cell = (n, draw) => {
      c.save();
      c.translate((n % 2) * S, Math.floor(n / 2) * S);
      draw();
      c.restore();
    };
    const disc = (r, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(S / 2, S / 2, r, 0, TAU);
      c.fill();
    };
    cell(0, () => {
      disc(124, '#6d6a64');
      disc(108, '#2c2d2e');
      disc(103, '#5b5a57');
      for (let r = 26; r < 100; r += 17)
        for (let i = 0; i < Math.round(r / 3.4); i++) {
          const a = (i * TAU) / Math.round(r / 3.4);
          c.save();
          c.translate(S / 2 + r * Math.cos(a), S / 2 + r * Math.sin(a));
          c.rotate(a);
          c.fillStyle = '#7d7b76';
          c.fillRect(-5, -4, 10, 8);
          c.fillStyle = '#3b3b3b';
          c.fillRect(5, -4, 2, 8);
          c.restore();
        }
      for (const a of [0, PI]) {
        c.fillStyle = '#1c1d1e';
        c.fillRect(S / 2 + 88 * Math.cos(a) - 5, S / 2 - 9, 10, 18);
      }
    });
    cell(1, () => {
      c.fillStyle = '#76736c';
      c.fillRect(4, 4, 248, 248);
      c.fillStyle = '#17191b';
      c.fillRect(18, 18, 220, 220);
      c.fillStyle = '#5d5e5d';
      for (let x = 18; x < 238; x += 24) c.fillRect(x, 18, 11, 220);
      c.fillRect(18, 118, 220, 14);
      c.fillStyle = '#5a4a32aa';
      for (let i = 0; i < 26; i++) c.fillRect(22 + rng() * 205, 24 + rng() * 205, 7, 3);
    });
    cell(2, () => {
      disc(118, '#5f5d58');
      disc(98, '#343638');
      disc(92, '#6a6965');
      c.fillStyle = '#2b2c2d';
      c.fillRect(S / 2 - 34, S / 2 - 7, 68, 14);
    });
    cell(3, () => {
      c.fillStyle = '#8b877e';
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#4b4a47';
      c.fillRect(10, 10, 236, 236);
      for (const x of [15, 131]) {
        c.fillStyle = '#918c82';
        c.fillRect(x, 15, 110, 226);
        c.fillStyle = '#a5a096';
        for (let y = 24; y < 236; y += 18) for (let u = x + 8 + ((y / 18) % 2 | 0) * 9; u < x + 100; u += 18) c.fillRect(u, y, 9, 4);
        c.fillStyle = '#3a3936';
        c.fillRect(x + 46, 120, 18, 8);
      }
    });
  });
  return new T.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.62, metalness: 0.25 });
}
export const covers = { sewer: [0, 0.5, 0.36], gully: [0.5, 0.5, 0.3], valve: [0, 0, 0.13], phone: [0.5, 0, 0.52] };
