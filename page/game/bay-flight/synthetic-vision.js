import { at, clamp, rad, relative, terrain } from './geography.js';

// A small height-field renderer for the synthetic vision option. One sample
// per column at increasing distances. Nearer ridges occlude the lower parts
// of further hills. This uses the game terrain, without buildings or weather.
export function syntheticVision() {
  const buffer = document.createElement('canvas');
  const size = 208;
  const cx = size / 2;
  const focal = 83 / 23 / rad;
  buffer.width = buffer.height = size;
  const context = buffer.getContext('2d');
  const image = context.createImageData(size, size);
  const rgba = image.data;
  const ranges = Array.from({ length: 98 }, (_, i) => 3 + i * 1.22 + 0.024 * i ** 3);
  let previous = -Infinity,
    lastFlight;
  function render(s) {
    const sh = Math.sin(s.h),
      ch = Math.cos(s.h);
    rgba.fill(0);
    for (let x = 0; x < size; x++) {
      const tangent = (2 * (x - cx)) / focal;
      const dx = sh + ch * tangent,
        dz = -ch + sh * tangent;
      let bottom = size,
        prevHeight = 0,
        prevDepth = 0;
      for (const depth of ranges) {
        const h = terrain(s.x + dx * depth, s.z + dz * depth);
        const y = clamp(Math.round(cx + ((s.y - Math.max(0, h)) * focal) / (2 * depth)), 0, size);
        if (y < bottom) {
          const slope = (h - prevHeight) / (depth - prevDepth);
          const shade = clamp(0.8 + 1.1 * slope, 0.49, 1.4);
          const fog = Math.min(0.78, depth / 23000);
          const high = clamp(h / 625, 0, 1);
          const r = h <= 0 ? 14 : (113 + 83 * high) * shade;
          const g = h <= 0 ? 93 : (132 + 12 * high) * shade;
          const b = h <= 0 ? 156 : (66 + 24 * high) * shade;
          for (; bottom > y;) {
            const p = (--bottom * size + x) * 4;
            rgba[p] = r + (163 - r) * fog;
            rgba[p + 1] = g + (191 - g) * fog;
            rgba[p + 2] = b + (206 - b) * fog;
            rgba[p + 3] = 255;
          }
          if (!bottom) break;
        }
        prevHeight = h;
        prevDepth = depth;
      }
    }
    context.putImageData(image, 0, 0);
  }
  // Clip runway corners at the near plane so passing the threshold does
  // not produce an inverted polygon behind the aircraft.
  function runway(c, s, dest) {
    let corners = [
      at(dest, 0, -dest.width / 2),
      at(dest, dest.length, -dest.width / 2),
      at(dest, dest.length, dest.width / 2),
      at(dest, 0, dest.width / 2),
    ].map((p) => relative(s, p));
    const near = Math.max(3, s.y - dest.y);
    const proj = ([z, x]) => [(x * focal) / z, ((s.y - dest.y) * focal) / z];
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const [z, x] = corners[i],
        [Z, X] = corners[(i + 1) % 4];
      if (z >= near) c.lineTo(...proj([z, x]));
      if (z < near !== Z < near) c.lineTo(...proj([near, x + ((X - x) * (near - z)) / (Z - z)]));
    }
    c.closePath();
    c.fillStyle = '#36373c';
    c.fill();
    c.strokeStyle = '#fffce3';
    c.lineWidth = 1.5;
    c.stroke();
  }
  return function draw(c, d, shift) {
    const { s, dest } = d;
    if (lastFlight !== s || s.time - previous >= 0.075 || s.time < previous) {
      render(s);
      lastFlight = s;
      previous = s.time;
    }
    c.save();
    c.translate(0, shift);
    c.drawImage(buffer, -size, -size, size * 2, size * 2);
    if (d.range < 5 && s.y > dest.y) runway(c, s, dest);
    c.restore();
  };
}
