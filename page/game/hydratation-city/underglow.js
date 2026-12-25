import * as T from 'three';
import { height, onMedian } from './world.js';
import { pavement } from './handling.js';
import { halfLength, halfWidth } from './contacts.js';
import { inPaddock, neonSettings, shops, tuning } from './speedway.js';

// The flat concrete apron in speedway-view.js shares the workshop's datum.
const workshop = shops.find((shop) => shop.place === tuning);
export const padHeight = height(workshop.x, workshop.z) + 0.035;
export const onTuningPad = (x, z) => Math.abs(x - workshop.x) <= workshop.w / 2 &&
  z >= workshop.z - workshop.d / 2 - 16 && z <= workshop.z - workshop.d / 2;

// Four recessed strips. Use metres in the car's local frame so the falloff
// stays short even on a pickup, and stop the side lights before each wheel.
function underbodyLight(body, car) {
  const wheel = body.userData.wheels[0].position;
  const width = Math.min(halfWidth(car), Math.abs(wheel.z) + 0.14);
  const length = halfLength(car);
  const geometry = new T.PlaneGeometry(2 * (length + 0.55), 2 * (width + 0.55), 8, 6).rotateX(-Math.PI / 2);
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: {
      tint: { value: new T.Color() },
      size: { value: new T.Vector3(length, width, Math.abs(wheel.x)) },
    },
    vertexShader: `
      varying vec2 ground, floorPoint;
      void main() {
        ground = position.xz;
        // The glass is transparent and some models have no cabin floor.
        // Block light seen through the car at the height of the chassis.
        vec3 eye = -modelViewMatrix[3].xyz * mat3(modelViewMatrix);
        floorPoint = mix(ground, eye.xz, .28 / max(.28, eye.y - position.y));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 ground, floorPoint;
      uniform vec3 tint, size;
      float strip(float across, float along, float end) {
        float distanceToStrip = length(vec2(across, max(0., along - end)));
        float soft = max(0., 1. - distanceToStrip / .61);
        return .67 * soft * soft + .52 * (1. - smoothstep(0., .32, distanceToStrip));
      }
      void main() {
        vec2 p = abs(ground);
        float sill = strip(p.y - size.y + .12, p.x, size.z - .49);
        float bumper = strip(p.x - size.x + .34, p.y, size.y - .36);
        vec2 edge = abs(floorPoint) - size.xy;
        float visible = smoothstep(-.12, -.03, max(edge.x, edge.y));
        gl_FragColor = vec4(tint, visible * min(1., sill + .85 * bumper));
        #include <colorspace_fragment>
      }
    `,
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

export function updateUnderglow(body, car, kit) {
  let mesh = body.userData.underglow;
  const light = kit && neonSettings(kit);
  if (!light?.on || car.wreck || car.sinking || car.ramp || car.carrier) {
    if (mesh) mesh.visible = false;
    return;
  }
  if (!mesh) {
    mesh = underbodyLight(body, car);
    body.userData.underglow = mesh;
  }
  mesh.visible = true;
  followRoad(mesh, body, car);
  mesh.material.uniforms.tint.value.set(light.color);
}
