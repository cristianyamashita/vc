import * as T from 'three';
import { height, onMedian } from './world.js';
import { pavement } from './handling.js';
import { inPaddock, neonSettings, shops, tuning } from './speedway.js';

// One 512px light mask per pattern, mirrored at the centre of the car.
// The nose points up. Colour and brightness belong to the individual car.
const masks = new Map();
function halo(ctx, x, y, w, h, power) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w, h);
  const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  fade.addColorStop(0, '#fff');
  fade.addColorStop(0.42, '#ffffff93');
  fade.addColorStop(1, '#ffffff00');
  ctx.fillStyle = fade;
  ctx.globalAlpha = power;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

// The shoulder leads the stroke. Outer feathers fan out and trail the
// wrist, then fold back on the return stroke.
function wing(ctx, t) {
  const beat = t * 3.5;
  const lift = (1 + Math.sin(beat)) / 2;
  const spread = (1 + Math.sin(beat - 0.7)) / 2;
  const wristX = 188 + 38 * lift, wristY = 160 - 49 * lift;
  const tipX = 350 + 132 * spread, tipY = 160 - 127 * spread;
  halo(ctx, wristX, wristY + 82, 213, 172, 0.2);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  function feather(x, y, u, v, width, bend, alpha) {
    const dx = u - x, dy = v - y;
    const length = Math.hypot(dx, dy);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(length * 0.18, bend - width, length * 0.86, bend - width * 0.26, length, 0);
    ctx.bezierCurveTo(length * 0.72, bend + width * 0.72, length * 0.17, bend + width * 0.95, 0, 0);
    // Leave a dark separation where the shorter coverts overlap the primaries.
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#fff';
    ctx.lineWidth = 6;
    ctx.fill();
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    const fade = ctx.createLinearGradient(0, 0, length, 0);
    fade.addColorStop(0, '#ffffffa8');
    fade.addColorStop(0.58, '#ffffff44');
    fade.addColorStop(1, '#fff');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fade;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(length * 0.15, bend, length * 0.53, bend, length * 0.88, bend * 0.31);
    ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < 12; i++) {
    const f = i / 11;
    const x = tipX - (tipX - 139) * (0.42 * f + 0.58 * f * f);
    const y = tipY + (434 - tipY) * Math.sin(f * 1.48) + 10 * f * Math.sin(beat - 1.7 * f);
    feather(wristX - (wristX - 74) * f, wristY + (268 - wristY) * f, x, y, 29 - 10 * f, 37 - 63 * f, 1);
  }
  for (let i = 0; i < 8; i++) {
    const f = i / 7;
    feather(72, 239 + 47 * f, wristX + 70 - 154 * f, wristY + 9 + 205 * f, 23, -23, 0.93);
  }
  ctx.beginPath();
  ctx.moveTo(76, 233);
  ctx.bezierCurveTo(143, 92 - 46 * lift, wristX, wristY + 42, tipX, tipY);
  ctx.bezierCurveTo(wristX, wristY + 68, 163, 126 - 46 * lift, 78, 258);
  ctx.fillStyle = '#fff';
  ctx.fill();
}

function flames(ctx, t) {
  halo(ctx, 156, 275, 132, 194, 0.32);
  for (let i = 0; i < 5; i++) {
    const x = 99 + i * 50, y = 82 + i * 24;
    const sway = 32 * Math.sin(t * 4.7 + i * 1.94);
    const tip = 395 + 44 * Math.cos(i * 2 + t * 3.6) - i * 9;
    ctx.beginPath();
    ctx.moveTo(84, y);
    ctx.bezierCurveTo(x + 156, y + 102, x - 36, tip - 63, x + 79 + sway, tip + 62);
    ctx.bezierCurveTo(x - 101, tip - 28, x + 130, y + 142, 84, y);
    ctx.fillStyle = '#ffffff65';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawMask(ctx, mode, time) {
  ctx.clearRect(0, 0, 512, 512);
  const solid = mode === 'neonSolid';
  halo(ctx, 72, 256, 170, 228, solid ? 0.85 : 0.45);
  if (solid) {
    halo(ctx, 88, 256, 56, 134, 0.8);
  } else if (mode === 'neonWings') wing(ctx, time);
  else if (mode === 'neonFlames') flames(ctx, time);
  else if (mode === 'neonRays') {
    for (let i = -4; i <= 4; i++) {
      const x = 392 - i * i * 10;
      const y = 256 + i * 48;
      const gradient = ctx.createLinearGradient(78, 0, x, 0);
      gradient.addColorStop(0, '#fff');
      gradient.addColorStop(0.72, '#ffffffbd');
      gradient.addColorStop(1, '#ffffff00');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(78, 250 + i * 22);
      ctx.lineTo(x, y - 15);
      ctx.lineTo(x, y + 15);
      ctx.lineTo(78, 262 + i * 22);
      ctx.fill();
    }
  } else if (mode === 'neonChase') {
    for (let i = 0; i < 10; i++) {
      const y = 85 + i * 36;
      const light = ((time * 7 - i) % 10 + 10) % 10;
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.14 + 0.86 * Math.exp(-light * 0.53)) + ')';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(93, y);
      ctx.lineTo(158, y + 24);
      ctx.lineTo(223, y);
      ctx.stroke();
    }
  }
}

function texture(mode, time) {
  if (mode === 'neonPulse') mode = 'neonSolid';
  let map = masks.get(mode);
  if (!map) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    map = new T.CanvasTexture(canvas);
    masks.set(mode, map);
  }
  const frame = mode === 'neonSolid' || mode === 'neonRays' ? 0 : Math.floor(time * 30);
  if (frame !== map.userData.frame) {
    drawMask(map.image.getContext('2d'), mode, time);
    map.userData.frame = frame;
    map.needsUpdate = true;
  }
  return map;
}

// The flat concrete apron in speedway-view.js shares the workshop's datum.
const workshop = shops.find((shop) => shop.place === tuning);
export const padHeight = height(workshop.x, workshop.z) + 0.035;
export const onTuningPad = (x, z) => Math.abs(x - workshop.x) <= workshop.w / 2 &&
  z >= workshop.z - workshop.d / 2 - 16 && z <= workshop.z - workshop.d / 2;

function projection(body) {
  const geometry = new T.PlaneGeometry(7.6, 11.4, 8, 14).rotateX(-Math.PI / 2);
  const { position, uv } = geometry.attributes;
  const track = Math.abs(body.userData.wheels[0].position.z);
  for (let i = 0; i < position.count; i++) {
    const side = Math.abs(position.getZ(i));
    uv.setXY(i, side / 5.7, 0.5 + position.getX(i) / 7.6);
    // Match the roots of the projections to this vehicle's sills.
    position.setZ(i, position.getZ(i) * (1 + (track - 0.84) / Math.max(0.84, side)));
  }
  const material = new T.MeshBasicMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  });
  (body.userData.localMaterials ??= []).push(material);
  const mesh = new T.Mesh(geometry, material);
  mesh.renderOrder = 1;
  body.add(mesh);
  return mesh;
}

// Cancel suspension roll and pitch. Sample the ground in world coordinates
// instead of lifting a flat decal with the chassis when the car turns.
function followRoad(mesh, body, car) {
  const { x, y, z } = body.position;
  const { x: roll, y: yaw, z: pitch } = body.rotation;
  mesh.rotation.set(-roll, 0, -pitch, 'ZXY');
  const state = mesh.userData;
  if (state.x === x && state.y === y && state.z === z && state.yaw === yaw &&
      state.pitch === car.pitch && state.floor === car.floor) return;
  Object.assign(state, { x, y, z, yaw, pitch: car.pitch, floor: car.floor });
  const a = Math.cos(yaw), b = Math.sin(yaw);
  const { position } = mesh.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i), v = position.getZ(i);
    const X = x + a * u + b * v, Z = z - b * u + a * v;
    let surface;
    if (car.floor !== 'G') {
      surface = car.y + 0.075 + u * Math.tan(car.pitch || 0);
    } else if (onTuningPad(X, Z)) surface = padHeight;
    else {
      const lift = onMedian(X, Z) ? 0.25 :
        pavement(X, Z) ? 0.041 : inPaddock({ x: X, z: Z, floor: 'G' }) ? 0.03 : 0;
      surface = height(X, Z) + lift;
    }
    position.setY(i, surface - y + 0.005);
  }
  position.needsUpdate = true;
}

export function updateUnderglow(body, car, kit, time) {
  let mesh = body.userData.underglow;
  const light = kit && neonSettings(kit);
  if (!light?.on || car.wreck || car.sinking || car.ramp || car.carrier) {
    if (mesh) mesh.visible = false;
    return;
  }
  if (!mesh) {
    mesh = projection(body);
    body.userData.underglow = mesh;
  }
  mesh.visible = true;
  followRoad(mesh, body, car);
  mesh.material.map = texture(light.mode, time);
  const power = light.mode === 'neonPulse' ? 0.65 + 0.5 * Math.sin(time * 3.7) : 1;
  mesh.material.color.set(light.color).multiplyScalar(1.15 * power);
}
