// Body, skin and face of a player. The appearance code is stored beside the
// hair (p.hair.me), so saves, rooms and every view already carry it. A player
// who never chose has no code and keeps the first look.
export const bodies = ['m', 'f'];
export const skinTones = ['#ebbd9b', '#e6b18c', '#e2a47d', '#cf9268', '#b47a52', '#94603e', '#754930', '#523223'];
// Width of the whole face, then of everything below the cheekbones.
export const faceShapes = {
  oval: { face: 1, jaw: 1 },
  slim: { face: 0.94, jaw: 0.94 },
  round: { face: 1.05, jaw: 1.05 },
  square: { face: 1, jaw: 1.11 },
};
export const eyeColors = { brown: '#5b3a22', hazel: '#97743c', green: '#5f8a57', blue: '#5a8fc4' };
export const firstLook = 'm2000';

const shapes = Object.keys(faceShapes), eyes = Object.keys(eyeColors);
// Five regions fit in two base-32 digits. Keep the old hex suffix for
// standard hips so existing looks compare equal. The optional suffix keeps
// the full order with a haircut within the room's 18-character limit.
export const physiqueFields = ['hips', 'torso', 'arms', 'legs', 'glutes'];
export const defaultLevel = 1;
function physiqueCode(levels) {
  const packed = physiqueFields.reduce((n, field) => n * 4 + (levels?.[field] ?? defaultLevel), 0);
  if (packed === 0x155) return '';
  if (packed >> 8 === defaultLevel) return 'b' + (packed & 255).toString(16).padStart(2, '0');
  return 'h' + packed.toString(32).padStart(2, '0');
}
export const validCharacter = (code) => typeof code === 'string' && /^(m[0-7][0-3]{3}|f[0-7][0-3]{2}[02])(?:b[0-9a-f]{2}|h[0-9a-v]{2})?$/.test(code);
export function readCharacter(code) {
  if (!validCharacter(code)) code = firstLook;
  const [body, tone, shape, eye, extras] = code;
  const packed = code[5] === 'h' ? parseInt(code.slice(6), 32) : 256 + parseInt(code.slice(6), 16);
  const physique = code.length > 5 && Object.fromEntries(physiqueFields.map((field, i) => [field, (packed >> (8 - i * 2)) & 3]));
  return { body, tone: +tone, face: shapes[shape], eyes: eyes[eye], beard: !!(extras & 1), glasses: !!(extras & 2), ...(physique && { physique }) };
}
export const bodyOf = (hair) => validCharacter(hair?.me) ? hair.me[0] : 'm';
// Only one of the bodies has a beard mesh.
export const writeCharacter = ({ body, tone, face, eyes: eye, beard, glasses, physique }) =>
  body + tone + shapes.indexOf(face) + eyes.indexOf(eye) + ((beard && body === 'm' ? 1 : 0) + (glasses ? 2 : 0)) + physiqueCode(physique);
// The body of a resident follows from their number, for the drawing and the voice.
export const sexOf = (id) => {
  const x = Math.sin(id * 127.1 + 311.7 + 17.3) * 43758.5453;
  return x - Math.floor(x) < 0.5 ? 'm' : 'f';
};
