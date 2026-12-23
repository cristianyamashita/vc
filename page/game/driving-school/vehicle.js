import * as T from 'three';
import { automobile, Batch, canvasMap, frontOccupant } from '../hydratation-city/models.js';
import { roadModels } from '../hydratation-city/road-cars.js';
import { bodyPanels } from '../hydratation-city/body-panels.js';
import { cockpit } from '../hydratation-city/cockpit.js';
import { loadPeople } from '../hydratation-city/people.js';
import { tachometer } from '../hydratation-city/drivetrain.js';
import { gearLabel } from './simulation.js';
import { offset } from './course.js';

const PI = Math.PI,
  id = 'AOBA-16',
  white = 0xf2f5f7;
function livery(car) {
  const b = new Batch();
  const { side } = bodyPanels({ ...roadModels.car, wrap: (x) => x });
  const door = canvasMap('unit-road-aoba', 1536, 512, (ctx, w, h) => {
    ctx.fillStyle = '#104571';
    ctx.font = 'italic 1000 153px Arial';
    ctx.fillText('AOBA', 95, 215);
    ctx.fillStyle = '#176698';
    ctx.font = 'bold 79px sans-serif';
    ctx.fillText('あおば自動車学校', 95, 319);
    ctx.fillStyle = '#008c9c';
    ctx.font = 'bold 52px Arial';
    ctx.fillText('D R I V I N G    S C H O O L', 95, 394);
    ctx.fillStyle = '#163e64';
    ctx.font = 'italic bold 190px Arial';
    ctx.fillText('16', 1334, 363, 171);
    for (const [i, color] of ['#163e64', '#06b6bb', '#ffc131'].entries()) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(710 + i * 154, 512);
      ctx.lineTo(1010 + i * 154, 0);
      ctx.lineTo(1145 + i * 154, 0);
      ctx.lineTo(845 + i * 154, 512);
      ctx.fill();
    }
    ctx.fillStyle = '#12b2b4';
    ctx.fillRect(0, 456, w, 42);
    ctx.fillStyle = '#133d69';
    ctx.fillRect(0, 422, w, 28);
  });
  for (const s of [-1, 1]) {
    b.surface(30, 16, (u, v) => side((u - 0.5) * 1.91 * s, 0.276 + v * 0.512, s, 0.012), 0xffffff, 0, door);
    // The yellow and blue flashes carry on over the front fenders.
    for (const [j, color] of [0x14578a, 0x05b7b7, 0xffb829].entries()) {
      b.surface(
        8,
        5,
        (u, v) => side(0.83 + j * 0.105 + 0.48 * v + 0.1 * u, 0.704 + 0.141 * v, s, 0.013),
        color,
        2,
        '',
        s < 0,
      );
    }
  }
  const test = canvasMap('ds-test', 512, 256, (c) => {
    c.fillStyle = '#fffff9';
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = '#19222b';
    c.textAlign = 'center';
    c.font = 'bold 64px sans-serif';
    c.fillText('仮 免 許', 256, 77);
    c.font = '900 142px sans-serif';
    c.fillText('練習中', 256, 227);
  });
  for (const s of [-1, 1]) {
    b.box(2.32 * s, 0.409, 0.398, 0.052, 0.239, 0.447, 0x1d2733);
    b.face(2.35 * s, 0.409, 0.398, 0.421, 0.213, test, 0xffffff, 1, 0, (s * PI) / 2);
  }
  b.build(car);
  const glass = new Batch();
  roadModels.car.body(glass, new Batch(), canvasMap, '', white, false, false);
  for (const k of glass.buffers.keys()) if (k !== 'tint' && k !== 'panorama') glass.buffers.delete(k);
  return glass.build(car);
}

export function schoolCar(scene, reflections) {
  canvasMap('plate' + id, 384, 172, (c, w, h) => {
    c.fillStyle = '#fffef1';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#134530';
    c.textAlign = 'center';
    c.font = 'bold 48px sans-serif';
    c.fillText('多 摩  ５００', 192, 49);
    c.font = 'bold 41px sans-serif';
    c.fillText('わ', 34, 120);
    c.font = 'bold 111px Arial';
    c.fillText('12-16', 209, 152, 287);
  });
  const car = automobile(scene, white, id, 'car', true);
  const glass = livery(car);
  const panel = cockpit(car);
  let examiner = frontOccupant(car, 'car', 0x20374f, false);
  const clipboard = new Batch();
  clipboard.box(0.245, 0.722, -0.383, 0.265, 0.021, 0.192, 0x473327, 0, '', null, 0, 0, -0.19);
  clipboard.box(0.245, 0.736, -0.383, 0.252, 0.008, 0.183, white, 0, '', null, 0, 0, -0.19);
  for (let i = 0; i < 10; i++)
    clipboard.box(0.15 + i * 0.02, 0.76 - i * 0.0038, -0.383, 0.002, 0.003, 0.147, 0x606571);
  clipboard.build(car).position.y = 0.042;
  const uniforms = { top: { style: 'blazer', color: 0x21324d }, bottom: { style: 'slacks', color: 0x23344a } };
  loadPeople(false)
    .then(() => {
      car.remove(examiner);
      examiner = frontOccupant(
        car,
        'car',
        0x23344a,
        false,
        { me: 'f1000', style: 'buns', color: 0x211c1e },
        uniforms,
      );
      car.userData.redress('student', {
        hair: { me: 'm1000', style: 'crop', color: 0x251f1c },
        clothes: { ...uniforms, top: { style: 'shirt', color: 0xcad8e5 } },
      });
    })
    .catch((err) => console.warn('School crew', err));
  const blink = [-1, 1].map((s) => {
    const lamp = new Batch();
    lamp.box(2.136, 0.645, s * 0.72, 0.06, 0.052, 0.134, 0xffab05, 1);
    lamp.box(-2.175, 0.703, s * 0.711, 0.087, 0.059, 0.159, 0xffad08, 1);
    lamp.ball(0.55, 0.996, s * 1.029, 0.067, 0.019, 0.014, 0xffad08, 1);
    return lamp.build(car);
  });
  const lights = new Batch();
  for (const s of [-1, 1]) lights.ball(2.2, 0.666, 0.561 * s, 0.048, 0.06, 0.097, 0xf9ffff, 1);
  const beams = lights.build(car);
  const blades = [-0.76, -0.035].map((z) => {
    const arm = new Batch();
    arm.bar([0, 0, 0], [0, 0, 0.47], 0.009, 0x18191e);
    arm.box(0, 0.009, 0.466, 0.039, 0.014, 0.5, 0x16191b);
    return arm.build(car, 1.054, 0.929, z);
  });
  car.traverse((o) => {
    const finish = o.material?.userData.cityFinish;
    if (finish) reflections.bind(o.material, finish);
  });
  function update(c, course, t, inside, dt, camera, yaw, pitch) {
    const { height } = course;
    const front = offset(c, 0, 1.35),
      rear = offset(c, 0, -1.35);
    const y = (height(front.x, front.z) + height(rear.x, rear.z)) / 2;
    car.position.set(c.x, y + 0.006 + c.bump, c.z);
    car.rotation.set(c.roll, -c.a, c.pitch, 'YZX');
    glass.visible = car.userData.driver.visible = !inside;
    car.userData.brake.visible = c.brake > 0.06 || c.hand;
    beams.visible = c.lamps;
    blink.forEach((s, i) => (s.visible = c.signal === (i ? 1 : -1) && t % 0.8 < 0.41));
    blades.forEach((s, i) => {
      const a = c.wiper ? 0.58 * (1 - Math.cos(t * 5)) : 0;
      s.rotation.set(-a, 0.957 * -a, 0, 'YXZ');
      s.position.y = 0.91 + 0.01 * i;
    });
    for (const w of car.userData.wheels) {
      const side = Math.sign(w.position.z);
      w.rotation.y = (side > 0 ? 0 : PI) - (w.position.x > 0 ? c.steer : 0);
      w.rotation.z = -c.spin * side;
      if (w.userData.caliper) w.userData.caliper.rotation.z = -w.rotation.z;
    }
    tachometer.id = id;
    tachometer.rev = c.rpm / 6500;
    if (inside)
      panel.update(
        camera,
        { ...c, id, type: 'car', sedan: true, gearLabel: gearLabel(c), wheelAngle: -c.steer * 13.5 },
        yaw,
        pitch,
        dt,
      );
    return y;
  }
  return { car, update, reflect: panel.reflect };
}
