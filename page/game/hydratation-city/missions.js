// Each contract has its own real-time deadline. Changing the city clock or
// pausing the solo simulation must not change how long a player has to wait.
import { fieldById } from './airfields.js';
import { bonus, hideout, loads } from './armored.js';
import { buildings, truckingStops, workshop } from './world.js';

export const missionHours = 2;
export const remainingSeconds = (p, key) =>
  Math.max(0, Math.ceil(((p.missionReady?.[key] || 0) - Date.now()) / 1000));

const villa = buildings.find((b) => b.kind === 'villa' && b.z > 700 && b.z < 800 && b.facing === 1);
const origin = fieldById('mira').stands.plane;
const stop = (task, point, name = point.name) => ({ ...point, name, task });
export const missions = {
  haul: {
    title: 'missionHaul',
    reward: 1800,
    type: 'boxTruck',
    steps: [
      stop('collectTruck', { x: 740, z: 806.4, floor: 'G' }, 'Nova'),
      stop('loadGoods', truckingStops[0]),
      stop('leaveTruck', truckingStops[2]),
    ],
  },
  target: {
    title: 'missionTarget',
    reward: 2600,
    steps: [stop('shootTarget', { x: villa.walk.x, z: villa.walk.z, floor: 'G' }, 'Laguna')],
  },
  theft: {
    title: 'missionTheft',
    reward: 2100,
    type: 'model3',
    steps: [stop('stealModel', truckingStops[5]), stop('leaveCar', truckingStops[3])],
  },
  transfer: {
    title: 'missionTransfer',
    reward: 950,
    type: 'suv',
    steps: [stop('collectSUV', truckingStops[8]), stop('leaveCar', workshop, 'Mira')],
  },
  airlift: {
    title: 'missionAirlift',
    reward: 6500,
    steps: [
      stop('collectPlane', origin, 'Mira'),
      stop('loadMail', fieldById('duna').visitor, 'Duna'),
      stop('unloadMail', fieldById('vale').visitor, 'Vale'),
      stop('returnAircraft', origin, 'Mira'),
    ],
  },
  // The truck moves, and armored.js keeps the mark on it. The pay depends on its load.
  armored: {
    title: 'missionArmored',
    reward: [loads[0], loads.at(-1)].map((value) => Math.round(value * (1 + bonus))),
    steps: [
      stop('stopArmored', { x: 0, z: 0, floor: 'G' }, 'Central'),
      stop('grabCash', { x: 0, z: 0, floor: 'G' }, 'Central'),
      stop('leaveCash', hideout, 'Delta'),
    ],
  },
};

export function advanceMission(job) {
  job.goal = missions[job.mission].steps[++job.stage];
}
