// Keep the original orange as the first finish for cars from older saves.
export const maverickPaints = {
  orange: 0xf08116,
  white: 0xf6f5f0,
  mistBlue: 0x79a8ce,
  red: 0xc42621,
  yellow: 0xffcc25,
  black: 0x101217,
  green: 0x1b5141,
  silver: 0xb9bec2,
  wine: 0x722036,
};

export function maverickStripe(color) {
  const { orange, white, yellow, red, black } = maverickPaints;
  if (color === black) return 0xc5c9cc;
  return [orange, white, yellow, red].includes(color) ? 0x101115 : null;
}

// Geometry in metres. The limits are gameplay settings before the workshop's
// 20% turbo boost. Both Beetles need distinct IDs in the nearest-car picker.
function classic(color, length, width, wheelbase, track, fast, pull, corner, brake, layout = 'rwd') {
  return { color, length, width, wheelbase, track, fast, pull, corner, brake, layout };
}

export const classics = {
  boss429: classic(0xb61921, 4.75, 1.83, 2.743, 1.5, 245, 12.1, 12.3, 17),
  singer: classic(0x9bbab5, 4.26, 1.82, 2.272, 1.52, 265, 13.5, 14.7, 19, 'rearEngine'),
  atlantic: classic(0x101621, 4.7, 1.76, 2.98, 1.35, 225, 10.6, 11.4, 16),
  bmw507: classic(0xfff4da, 4.38, 1.65, 2.48, 1.44, 215, 10.4, 12.6, 16),
  zagato: classic(0x245246, 4.27, 1.68, 2.36, 1.37, 250, 12.5, 13.4, 18),
  dawn: classic(0x542234, 4.98, 1.88, 3.048, 1.42, 185, 8.6, 10.4, 16),
  eType: classic(0xc82720, 4.45, 1.66, 2.438, 1.27, 240, 11.7, 13.1, 17),
  deluxe: classic(0x183963, 4.88, 1.82, 2.87, 1.48, 180, 8.8, 10.7, 16),
  willys: classic(0xe11818, 3.32, 1.51, 2.032, 1.23, 175, 8.9, 11.6, 16, 'utility'),
  opala: classic(0x101115, 4.61, 1.76, 2.667, 1.42, 210, 11, 12, 17),
  maverick: classic(maverickPaints.orange, 4.56, 1.79, 2.619, 1.42, 220, 11.5, 12.1, 17),
  beetleBlack: classic(0x0c0e13, 4.08, 1.54, 2.4, 1.31, 180, 9.2, 11.4, 16, 'rearEngine'),
  beetleGreen: classic(0x408f48, 4.08, 1.54, 2.4, 1.31, 180, 9.2, 11.4, 16, 'rearEngine'),
};
