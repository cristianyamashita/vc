// Drawn movement that takes its time (no Three.js). The simulation turns a vehicle at
// once, and only the picture of the lean or of the steering wheel follows slowly.
// `full` is the whole way, `out` the seconds it takes and `back` those to return.
export const bikeLean = { full: 0.92, out: 3.4, back: 1 };
export const wheelTurn = { full: 1.65, out: 1.6, back: 0.8 };

export function glide(state, target, dt, { full, out, back }) {
  state.at ??= target;
  state.v ??= 0;
  const step = Math.min(dt, 0.1), gap = target - state.at;
  const rate = full / (gap * state.at < 0 ? back : out);
  // Starts and ends softly, without passing the target.
  const wanted = Math.max(-rate, Math.min(rate, gap * 3));
  state.v += (wanted - state.v) * (1 - Math.exp(-12 * step));
  return (state.at += state.v * step);
}
