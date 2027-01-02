// How somebody sits: at ease on a sofa with an arm along its back, with both arms on
// those of an armchair, leaning on a table or a counter, or with the hands together on
// a bench. places.js says what there is around each place, and people.js moves the
// arms and the legs to the points given here. No Three.js.
//
// Points are in the size of the figure, from the middle of the seat: forward, up and
// to the right. `s` is -1 on the left and 1 on the right.
const { max, min } = Math;
const sides = [-1, 1];
const roll = (seed, n) => (((Math.imul((seed | 0) + 7919 * n, 2654435761) >>> 0) / 4294967296) * 997) % 1;

// `rests` has the back (how far behind the place, and its top above the seat) and the
// arms (how far to each side, 0 without one, and their top). `table` is how far its
// edge is and how high its top lies above the seat. `bath` is for sitting in warm water:
// how far the feet are and where the rim is, see places.js.
export function manner({ seat = 0.52, lean = 0, rests, table, bath, skirt, female, seed = 0, scale = 1, own = false, mate = false, plain = false, beside = null }) {
  const m = (v) => v / scale, ground = -m(seat) + 0.071, tall = seat > 0.66, flat = lean > 0.5;
  if (bath) {
    // Legs stretched under the water, and the arms on the rim or in the lap
    const { legs, rim } = bath, up = m(-seat) + 0.11;
    return {
      lean, shift: 0, nod: 0.5 * lean, aside: 0, tilt: 0, turn: 0, way: 'bath',
      legs: sides.map((s) => ({ ankle: [m(legs), up, s * 0.1], knee: [0.3, 1, s * 0.05], foot: { free: 0 } })),
      arms: sides.map((s) => rim
        ? { at: [-m(rim[0]), m(rim[2]) + 0.05, s * m(rim[1])], raise: rim[0] > 0 ? 0.12 : 0, elbow: [-0.8, -0.2, s * 0.8], point: rim[0] > 0 ? [0.1, -0.1, s] : [1, -0.1, 0] }
        : { thigh: 0.5, shift: 0, elbow: [-0.5, -0.4, s], point: [1, -0.1, -s * 0.3] }),
    };
  }
  const sofa = !flat && !!rests, atTable = !flat && table && table.at < 0.5;
  const pose = flat ? { lean, shift: 0, nod: 0.45 * (lean - 0.05) }
    : sofa ? { lean: 0.36, shift: m(0.07), nod: 0.26 }
    : atTable ? { lean: -0.13, shift: m(-0.02), nod: -0.04 } : { lean: lean || 0.05, shift: 0, nod: 0 };
  const back = -pose.shift;
  // Two friends on a sofa move closer, lean on each other and look at each other.
  const close = sofa && beside, to = close ? beside.side : 0, apart = close ? m(beside.gap) : 0, nearer = max(0, min(0.5, apart - 0.58));
  Object.assign(pose, { aside: to * nearer * (mate ? 0.6 : 0.4), tilt: to * (mate ? 0.13 : 0.03), turn: -to * (mate ? 0.42 : 0.34) });

  // --- legs
  let legs = null;
  const foot = (x, z, turn = 0) => ({ ankle: [x, ground, z], foot: { turn: -Math.sign(z) * turn } });
  const crossing = roll(seed, 3) < 0.5 ? 0 : 1;
  let way = 'open';
  if (!tall && !flat) {
    const pick = roll(seed, 1);
    way = skirt ? 'together' : atTable ? (female ? 'close' : 'open') : female ? (pick < 0.6 ? 'over' : 'close') : sofa ? (pick < 0.45 ? 'ankle' : 'open') : 'open';
    const front = back + 0.43 + (sofa ? 0.1 : 0.02);
    const plain = (s, wide, x = front) => ({ ...foot(x, s * wide, wide > 0.13 ? 0.2 : 0.05), knee: [1, 0.7, s * (wide > 0.13 ? 0.28 : 0)] });
    if (way === 'open') legs = sides.map((s) => plain(s, sofa ? 0.2 : 0.17, front + (sofa && s === (crossing ? 1 : -1) ? 0.07 : 0)));
    if (way === 'close') legs = sides.map((s) => plain(s, 0.085));
    if (way === 'together') {
      // Both knees to one side, one foot a little behind the other
      const to = crossing ? 1 : -1;
      legs = sides.map((s) => ({ ankle: [front - (s === to ? 0.01 : 0.06), ground, to * 0.1 + s * 0.05], knee: [1, 0.7, -s * 0.16], foot: { turn: -to * 0.16 } }));
    }
    if (way === 'over' || way === 'ankle') legs = sides.map((s, i) => {
      if (i !== crossing) return plain(s, way === 'over' ? 0.05 : 0.12);
      return way === 'over'
        ? { ankle: [back + 0.57, -0.13, -s * 0.1], knee: [0.55, 1, s * 0.05], foot: { free: 0.1 } }
        : { ankle: [back + 0.36, 0.245, -s * 0.2], knee: [0.75, 0.12, s], foot: { free: 0.05 } };
    });
  }

  // --- arms
  const thigh = (s, along = sofa ? 0.36 : 0.5, more) => ({ thigh: along, shift: s * 0.01, elbow: [-0.45, -0.4, s], point: [1, -0.16, -s * 0.32], ...more });
  const folded = (s) => ({ at: [back + 0.235 + s * 0.012, 0.25 + (s > 0 ? 0.03 : 0), s * 0.07], elbow: [-0.5, -0.7, s * 0.8], point: [0.4, -0.12, -s] });
  // Skirt or crossed legs: the lap is higher, and the hands lie on it.
  // With one leg over the other each hand stays on its own: reaching for the far one
  // would take the arm through the belly.
  const inLap = (s) => way === 'over' ? thigh(s, (crossing ? 1 : -1) === s ? 0.46 : 0.3, { shift: s * ((crossing ? 1 : -1) === s ? 0 : 0.035) }) : ({ thigh: s > 0 ? 0.3 : 0.24, lift: s > 0 ? 0.055 : 0.03, shift: -s * 0.035, elbow: [-0.45, -0.35, s], point: [0.45, -0.12, -s * 0.9] });
  let arms;
  if (flat) {
    const up = crossing ? 1 : -1;
    arms = sides.map((s) => s === up
      ? { head: [-0.1, 0.075, s * 0.07], elbow: [0.35, 0.1, s], point: [-0.1, 0.1, -s], palm: [1, 0.1, 0] }
      : { at: [back + 0.04, 0.27, s * 0.09], elbow: [-0.3, -0.5, s], point: [0.3, 0.05, -s] });
  } else if (sofa) {
    const open = sides.map((s, i) => !rests.arms[i]);
    // The arm along the back goes where there is room. Of two strangers side by side
    // only one does it, and whoever goes along leaves it to the player.
    const spread = close ? (own ? (to > 0 ? 1 : 0) : -1) : mate ? -1 : open[0] && open[1] ? (own ? crossing : -1) : open[1] ? 1 : open[0] && own ? 0 : -1;
    arms = sides.map((s, i) => {
      // Around the shoulders of who sits close by, with the hand on the far one
      if (i === spread && close) return { at: [back - 0.27, 0.65, s * (apart - nearer + 0.02)], raise: 0.2, elbow: [-1, -0.2, s * 0.2], point: [0.5, -0.4, s], palm: [0, -1, -s * 0.5] };
      if (i === spread) return { at: [-m(rests.back[0]) - 0.03, m(rests.back[1]) + 0.03, s * 0.58], raise: 0.16, elbow: [-1, 0.1, 0], point: [0.05, -0.03, s] };
      if (close && mate) return s === to ? thigh(s, 0.5) : inLap(s);
      const out = m(rests.arms[i]);
      // Only the arms of an armchair are close enough to rest on.
      if (out && out < 0.4) return { at: [back + 0.12, m(rests.high) + 0.05, s * out], elbow: [-0.7, -0.2, s], point: [1, -0.22, -s * 0.08] };
      return skirt || way === 'over' ? inLap(s) : thigh(s);
    });
  } else if (atTable) {
    arms = sides.map((s) => ({ at: [m(table.at) + 0.1 + (s > 0 ? 0.04 : 0), m(table.high) + 0.03, s * 0.12], elbow: [-0.35, -0.8, s * 0.75], point: [0.45, -0.06, -s * 0.9] }));
  } else if (tall || (plain && !skirt)) arms = sides.map((s) => thigh(s, 0.5));
  else {
    const pick = roll(seed, 2);
    if (skirt || female) arms = sides.map(inLap);
    else if (pick < 0.5) {
      // Forearms on the thighs, hands together between the knees
      pose.lean = -0.44;
      pose.nod = -0.34;
      arms = sides.map((s) => ({ at: [back + 0.43, 0.235, s * 0.055], elbow: [-0.5, -0.25, s], point: [0.75, -0.6, -s * 0.45], palm: [0.1, -0.35, -s] }));
    } else if (pick < 0.75) arms = sides.map((s) => s < 0 ? thigh(s) : { at: [back - 0.02, 0.04, s * 0.27], elbow: [-0.9, 0.1, s * 0.5], point: [0.8, -0.1, s * 0.5] });
    else arms = sides.map((s) => thigh(s, s < 0 ? 0.52 : 0.66));
  }
  return { ...pose, way, legs, arms };
}
