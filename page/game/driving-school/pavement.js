import * as T from 'three';
import { Batch } from '../hydratation-city/models.js';
import { groundPhoto } from '../hydratation-city/relief.js';
import { offset, trace } from './course.js';

const tar = groundPhoto('asphalt/color', 1);
const lawn = groundPhoto('grass/color', 1);
const PI = Math.PI;
export function texture(w, h, draw) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d'), w, h);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export function pavement(group, course) {
  const { W, E, H, M, roads, route, notes, paved, height, target } = course;
  const width = E - W + 48,
    depth = H + 56,
    left = W - 24,
    top = -30;
  const white = '#e4e4dc',
    asphalt = '#525358';
  const curb = new Batch();
  const map = texture(4096, 2048, (c, w, h) => {
    c.scale(w / width, h / depth);
    c.translate(-left, -top);
    c.fillStyle = '#7a9343';
    c.fillRect(left, top, width, depth);
    c.fillStyle = '#858580';
    c.fillRect(-45, -30, 94, 22);
    c.lineJoin = c.lineCap = 'round';
    for (const border of [true, false]) {
      for (const r of roads) {
        c.lineWidth = 2 * r.width + (border ? 0.54 : 0);
        c.strokeStyle = border ? '#b7b5a9' : asphalt;
        trace(c, r.points);
      }
    }
    // Break edge paint and the raised concrete at every connecting road.
    c.lineCap = 'butt';
    for (const r of roads) {
      for (const side of [-1, 1]) {
        let prev,
          paint = [];
        function stripe() {
          c.lineWidth = 0.135;
          c.strokeStyle = white;
          trace(c, paint);
          paint = [];
        }
        for (let j = 0; j < r.points.length; j++) {
          const p = r.points[j],
            q = offset(p, r.width * side);
          if (paved(q.x, q.z, 0.18, r)) {
            if (paint.length) stripe();
            prev = null;
            continue;
          }
          paint.push(offset(p, side * (r.width - 0.34)));
          if (prev) {
            const dx = q.x - prev.x,
              dz = q.z - prev.z,
              len = Math.hypot(dx, dz);
            const y = height(q.x, q.z),
              last = height(prev.x, prev.z);
            curb.box(
              (q.x + prev.x) / 2,
              0.048 + (y + last) / 2,
              (q.z + prev.z) / 2,
              len + 0.009,
              0.109,
              0.195,
              j % 5 ? 0xb9b8ae : 0xa9aaa3,
              0,
              '',
              null,
              0,
              -Math.atan2(dz, dx),
              Math.atan2(y - last, len),
            );
          }
          prev = q;
        }
        stripe();
      }
      if (r.kind === 'road') {
        c.lineWidth = 0.14;
        c.strokeStyle = white;
        c.setLineDash([3.3, 4.7]);
        trace(c, r.points);
        c.setLineDash([]);
        for (const side of [-1, 1])
          for (const wheel of [-0.74, 0.74]) {
            c.lineWidth = 0.47;
            c.strokeStyle = '#171c2615';
            trace(
              c,
              r.points.map((p) => offset(p, side * 1.84 + wheel)),
            );
          }
      }
    }
    function stamp(p, draw) {
      c.save();
      c.translate(p.x, p.z);
      c.rotate(p.a);
      draw();
      c.restore();
    }
    function crossing(x, z, a = 0) {
      stamp({ x, z, a }, () => {
        c.fillStyle = asphalt;
        c.fillRect(-2, -3.42, 4, 6.84);
        c.fillStyle = white;
        for (let k = -3; k <= 3; k++) c.fillRect(-1.52, k * 0.91 - 0.23, 3.04, 0.46);
      });
    }
    crossing(47, M + 6, PI / 2);
    crossing(47, M - 6, PI / 2);
    crossing(41, M);
    crossing(53, M);
    crossing(51, 1.85);
    // Tapered parking strip and backing boxes. Use the same coordinates
    // for the kerbs, the markings, the posts and the examination line.
    for (const [i, p] of course.bays.entries()) {
      stamp(p, () => {
        c.strokeStyle = white;
        c.lineWidth = 0.16;
        c.strokeRect(-7.7, -1.54, 7.65, 3.08);
        c.fillStyle = white;
        c.fillRect(-0.56, -1.45, 0.25, 2.9);
        c.rotate(PI / 2);
        c.font = 'bold 1.38px Arial';
        c.textAlign = 'center';
        c.fillText(String(i + 1), 0, 6.5);
      });
      curb.box(p.x, 0.075, p.z + 0.52, 3.82, 0.15, 0.21, 0xc2beb1);
    }
    stamp(course.stopBay, () => {
      c.strokeStyle = '#ffd176';
      c.lineWidth = 0.16;
      c.strokeRect(-7, -1.5, 9.5, 3.0);
      c.fillStyle = white;
      c.fillRect(2.05, -1.5, 0.31, 3);
    });
    for (const road of roads.filter((r) => r.kind === 's' || r.kind === 'crank')) {
      for (const p of [road.points[13], road.points.at(-14)]) {
        stamp(p, () => {
          c.fillStyle = white;
          for (const side of [-1, 1]) c.fillRect(-0.11, side * 0.98 - 0.5, 0.22, 1);
        });
      }
    }
    for (const n of notes) {
      const p = route.at(n.s + 2.35);
      if (n.action === 'stop' || n.action === 'signal')
        stamp(p, () => {
          c.fillStyle = white;
          c.fillRect(-0.32, -1.63, 0.38, 3.25);
          if (n.key === 'stop') {
            c.rotate(PI / 2);
            c.font = '900 1.4px sans-serif';
            c.textAlign = 'center';
            c.scale(1, 1.65);
            [...'止まれ'].forEach((ch, i) => c.fillText(ch, 0, 2 + i * 1.45));
          }
        });
      if (n.action === 'finish')
        stamp(route.at(n.s), () => {
          c.strokeStyle = '#f9d472';
          c.lineWidth = 0.15;
          c.strokeRect(-4.85, -1.54, 7.4, 3.08);
        });
    }
    c.fillStyle = white;
    c.fillRect(-3, -1.51, 0.17, 3);
    c.strokeStyle = white;
    c.lineWidth = 0.12;
    for (let i = 0; i < 7; i++) c.strokeRect(-34 + i * 3.5, -15, 3.5, 5.7);
    for (let i = 0; i < 3; i++)
      stamp(route.at(13 + i * 29), () => {
        if (i === 1) return;
        c.fillStyle = white;
        c.fillRect(-1.75, -0.113, 2.7, 0.226);
        c.beginPath();
        c.moveTo(1.82, 0);
        c.lineTo(0.46, -0.53);
        c.lineTo(0.46, 0.53);
        c.fill();
      });
    c.save();
    c.translate(29, 0);
    c.rotate(PI / 2);
    c.scale(1, 1.65);
    c.fillStyle = '#ffbd48';
    c.font = '900 2.1px Arial';
    c.textAlign = 'center';
    c.fillText(target, 0, 0.76);
    c.restore();
    for (const [x, z] of [
      [37, 0],
      [65, 3.7],
    ])
      stamp({ x, z, a: 0 }, () => {
        c.beginPath();
        c.moveTo(-1.7, 0);
        c.lineTo(0, -0.54);
        c.lineTo(1.7, 0);
        c.lineTo(0, 0.54);
        c.closePath();
        c.stroke();
      });
  });
  const geometry = new T.PlaneGeometry(width, depth, course.id === 2 ? width : 1, course.id === 2 ? depth : 1);
  geometry.rotateX(-PI / 2);
  geometry.translate(left + width / 2, 0, top + depth / 2);
  const a = geometry.attributes.position;
  for (let i = 0; i < a.count; i++) a.setY(i, height(a.getX(i), a.getZ(i)));
  geometry.computeVertexNormals();
  const material = new T.MeshStandardMaterial({ map, roughness: 0.91 });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tar: { value: tar }, lawn: { value: lawn } });
    s.vertexShader =
      'varying vec2 ground;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ground=position.xz;');
    s.fragmentShader =
      'uniform sampler2D tar,lawn; varying vec2 ground;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec3 base=diffuseColor.rgb;
      float grass=smoothstep(.015,.06,base.g-base.r);
      float stone=texture2D(tar,ground/3.65).g*11.8;
      float age=texture2D(tar,ground/14.).r*10.5;
      diffuseColor.rgb *= clamp(.29+.57*stone+.14*age,.39,2.4);
      vec3 blades=texture2D(lawn,ground/4.4).rgb;
      diffuseColor.rgb=mix(diffuseColor.rgb,blades*vec3(1.26,1.3,1.5)*(.48+.5*age),grass);
    `,
      );
  };
  const ground = new T.Mesh(geometry, material);
  ground.receiveShadow = true;
  group.add(ground);
  curb.build(group);
  return () => {
    map.dispose();
    material.dispose();
  };
}
