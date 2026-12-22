import * as T from 'three';
import { cast } from './relief.js';
import { atMedian, medians, piers, height, river, random, PI } from './world.js';

// All the concrete, markings and roadside details are instanced. The kerbs
// and planting bed follow the grade of the lower street, not the flyover.
export function underpasses({ add, canvas, concrete, cylinder, cube, spray, foliage, flush }) {
  const rng = random(531);
  const round = new T.CylinderGeometry(0.5, 0.5, 1, 32);
  const disk = new T.CircleGeometry(0.5, 48);
  const paint = new T.MeshStandardMaterial({ color: 0xffbe39, emissive: 0x593304 });
  const amber = new T.MeshBasicMaterial({ color: 0xffbd26 });
  const keepLeft = new T.MeshBasicMaterial({
    map: canvas(256, 256, (ctx) => {
      ctx.fillStyle = '#f8fcff';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#1062bb';
      ctx.beginPath();
      ctx.arc(128, 128, 116, 0, 2 * PI);
      ctx.fill();
      ctx.translate(128, 128);
      ctx.rotate(PI / 4);
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.moveTo(-20, -87);
      ctx.lineTo(20, -87);
      ctx.lineTo(20, 11);
      ctx.lineTo(61, -26);
      ctx.lineTo(61, 29);
      ctx.lineTo(0, 90);
      ctx.lineTo(-61, 29);
      ctx.lineTo(-61, -26);
      ctx.lineTo(-20, 11);
      ctx.fill();
    }),
  });
  // One flat decal per approach. Clip the chevron tips to the taper,
  // avoiding overlapping paint at the centre seam and along the edges.
  const stripes = [];
  for (let i = 0; i < 4; i++) {
    const d = 2.33 + i * 1.58;
    const w = (10 - d) * 0.202 - 0.22;
    const stripe = new T.Shape();
    stripe.moveTo(d, -w);
    stripe.lineTo(d + 0.68 * w, 0);
    stripe.lineTo(d, w);
    stripe.lineTo(d + 0.37, w);
    stripe.lineTo(d + 0.37 + 0.68 * w, 0);
    stripe.lineTo(d + 0.37, -w);
    stripe.closePath();
    stripes.push(stripe);
  }
  const chevrons = new T.ShapeGeometry(stripes).rotateX(-PI / 2);
  const hazard = new T.MeshBasicMaterial({
    map: canvas(160, 256, (ctx) => {
      ctx.fillStyle = '#171b1d';
      ctx.fillRect(0, 0, 160, 256);
      ctx.strokeStyle = '#ffc128';
      ctx.lineWidth = 37;
      for (let i = -1; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * 76 - 95);
        ctx.lineTo(160, i * 76 + 12);
        ctx.stroke();
      }
    }),
  });
  for (const { x, y, z, a, width, median } of piers) {
    const ground = height(x, z);
    const base = ground - (river(x, z) ? 6.3 : 0.5);
    const diameter = median ? 2.7 : 3.1;
    add(concrete, x, (y - 1.4 + base) / 2, z, diameter, y - 1.4 - base, diameter, cylinder);
    add(cast(0x838988), x, y - 2, z, 2.43, 1.52, width * 0.78, cube, -a);
    if (!median) continue;
    add(cast(0x646765), x, ground + 0.45, z, 3.04, 0.9, 3.04, round);
    for (const dy of [1.02, 1.35]) add(paint, x, ground + dy, z, 2.74, 0.13, 2.74, round);
    add(0x242b2f, x, ground + 1.18, z, 2.74, 0.2, 2.74, round);
  }

  flush();
  // Separate batches along each side so distant planting is culled.
  const districts = new Map();
  for (const bed of medians) {
    const key = [bed.east, bed.axis, Math.floor(bed.lo / 800)].join('/');
    if (!districts.has(key)) districts.set(key, []);
    districts.get(key).push(bed);
    const { lo, hi, east, radius: r } = bed;
    const angle = east ? 0 : -PI / 2;
    const at = (u, v = 0) => atMedian(bed, u, v);
    // Join adjacent terrain samples with pitched boxes. The little overlap
    // keeps the curb closed even where the surface changes slope.
    function span(material, u1, v1, u2, v2, lift, h, w) {
      const a = at(u1, v1),
        b = at(u2, v2);
      const delta = new T.Vector3(b.x - a.x, b.y - a.y, b.z - a.z);
      const rotation = new T.Quaternion().setFromEuler(
        new T.Euler(
          0,
          -Math.atan2(delta.z, delta.x),
          Math.atan2(delta.y, Math.hypot(delta.x, delta.z)),
          'YXZ',
        ),
      );
      add(
        material,
        (a.x + b.x) / 2,
        (a.y + b.y) / 2 + lift,
        (a.z + b.z) / 2,
        delta.length() + 0.012,
        h,
        w,
        cube,
        rotation,
        'flat',
      );
    }
    for (let u = lo; u < hi; u += 10) {
      const end = Math.min(hi, u + 10);
      span(cast(0x888883), u, 0, end, 0, 0.06, 0.31, r * 2);
      span(0x627241, u, 0, end, 0, 0.19, 0.07, r * 2 - 0.44);
      for (const s of [-1, 1]) {
        span(0xd2caba, u, s * (r - 0.1), end, s * (r - 0.1), 0.21, 0.093, 0.2);
        span(paint, u, s * 2.02, end, s * 2.02, 0.043, 0.014, 0.135);
        const { x, y, z } = at(u, s * r);
        add(amber, x, y + 0.136, z, 0.33, 0.085, 0.035, cube, angle, 'flat');
      }
    }
    for (const s of [-1, 1]) {
      const u = s < 0 ? lo : hi;
      const { x, y, z } = at(u);
      add(concrete, x, y + 0.061, z, r * 2, 0.335, r * 2, round);
      add(0xb6b5a8, x, y + 0.23, z, r * 2, 0.057, r * 2, round);
      add(0x39424a, x, y + 1, z, 0.082, 1.58, 0.082, cylinder);
      const yaw = angle + (s * PI) / 2;
      const face = at(u + s * 0.065);
      add(0x555b5d, x, y + 1.82, z, 0.96, 0.96, 0.085, disk, yaw + PI);
      add(keepLeft, face.x, y + 1.82, face.z, 0.96, 0.96, 1, disk, yaw);
      add(hazard, x, y + 0.814, z, 0.52, 0.89, 0.126, cube, yaw);
      for (const v of [-1.04, 1.04]) {
        const p = at(u + s * 0.41, v);
        add(0x333734, p.x, y + 0.46, p.z, 0.105, 0.46, 0.105, cylinder);
        add(amber, p.x, y + 0.626, p.z, 0.112, 0.086, 0.112, cylinder);
      }
      for (const side of [-1, 1]) {
        span(paint, u, 2.02 * side, u + 10 * s, 0, 0.044, 0.014, 0.14);
      }
      const rise = at(u + s * 10).y - y;
      const tilt = new T.Quaternion().setFromEuler(
        new T.Euler(0, angle + (s < 0 ? PI : 0), Math.atan2(rise, 10), 'YXZ'),
      );
      add(paint, x, y + 0.05, z, Math.hypot(10, rise) / 10, 1, 1, chevrons, tilt, 'flat');
    }
  }
  flush();
  for (const district of districts.values()) {
    for (const bed of district) {
      const { lo, hi, east } = bed;
      const angle = east ? 0 : -PI / 2;
      // Low shrubs preserve the driver's view of the side roads.
      for (let u = lo + 2.8; u < hi - 2; u += 2.2) {
        if (bed.columns.some((c) => Math.abs(c - u) < 2.4)) continue;
        const { x, y, z } = atMedian(bed, u, (rng() - 0.5) * 0.82);
        const size = 0.57 + rng() * 0.39;
        add(0x344d25, x, y + 0.24, z, 2.46, size * 0.69, 1.62, foliage, angle);
        spray(x, y + 0.42, z, 3.2, size + 0.45, rng() > 0.5 ? 0 : 1, 5);
        if (rng() < 0.24) spray(x, y + 0.66, z, 1.55, 0.53, 2, 3);
      }
    }
    flush();
  }
}
