import assert from 'node:assert/strict';
import { directions } from '../../../page/game/hydratation-city/directions.js';

const steps = (points, heading = 0) => directions(points.map(([x, z]) => ({x, z})), heading);
assert.deepEqual(steps([]), []);
assert.deepEqual(steps([[0,0], [3,0]]), []);
assert.deepEqual(steps([[0,0], [2000,0]]), [{turn:'navEnd', metres:2000}]);
assert.deepEqual(steps([[0,0], [-200,0]]), [{turn:'navBack', metres:0}, {turn:'navEnd', metres:200}]);
// Junction behind the car and repeated nodes from adjoining streets.
assert.deepEqual(steps([[50,0], [0,0], [250,0], [250,0], [250,80], [500,80]]),
  [{turn:'navRight', metres:200}, {turn:'navLeft', metres:80}]);
assert.deepEqual(steps([[250,28], [250,80], [500,80]], Math.PI / 2),
  [{turn:'navLeft', metres:52}, {turn:'navEnd', metres:250}]);
const bend = Array.from({length: 41}, (_, i) => [200 * Math.sin(i * Math.PI / 80), 200 * (1 - Math.cos(i * Math.PI / 80))]);
assert.equal(steps(bend)[0].turn, 'navEnd');
console.log('PASS straight, U-turn, successive turns, smooth bend and arrival');
