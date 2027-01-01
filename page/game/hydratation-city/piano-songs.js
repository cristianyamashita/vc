// The pieces that the piano plays by itself, all long in the public domain. A
// voice is a list of `note:length`, several notes joined by `+`, and `-` for a
// rest. Lengths count in the unit of the piece and stay until the next one.
// No DOM here, the tests read it too.
const names = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// The MIDI number: 60 is the middle C
export function pitch(name) {
  const [, letter, sign, octave] = /^([A-G])([#b]?)(\d)$/.exec(name);
  return 12 * (+octave + 1) + names[letter] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0);
}
function voice(text, unit, level, ring = 1) {
  const notes = [];
  let at = 0, last = 1;
  for (const token of text.trim().split(/\s+/)) {
    if (token === '|') continue;
    const [what, long] = token.split(':');
    if (long) last = +long;
    if (what !== '-') for (const name of what.split('+')) notes.push({ note: pitch(name), at: at * unit, long: last * unit * ring, level });
    at += last;
  }
  return { notes, long: at * unit };
}
function piece(unit, ...voices) {
  const all = voices.map(([text, level, ring]) => voice(text, unit, level, ring));
  return { notes: all.flatMap((v) => v.notes).sort((a, b) => a.at - b.at), long: Math.max(...all.map((v) => v.long)), voices: all.map((v) => v.long / unit) };
}
const times = (n, text) => Array(n).fill(text).join(' ');

// Bach, Prelude in C, BWV 846: every bar is the same figure over five notes.
const prelude = `C4 E4 G4 C5 E5,C4 D4 A4 D5 F5,B3 D4 G4 D5 F5,C4 E4 G4 C5 E5,C4 E4 A4 E5 A5,C4 D4 F#4 A4 D5,B3 D4 G4 D5 G5,B3 C4 E4 G4 C5,
  A3 C4 E4 G4 C5,D3 A3 D4 F#4 C5,G3 B3 D4 G4 B4,G3 Bb3 E4 G4 C#5,F3 A3 D4 A4 D5,F3 Ab3 D4 F4 B4,E3 G3 C4 G4 C5,E3 F3 A3 C4 F4,D3 F3 A3 C4 F4,
  G2 D3 G3 B3 F4,C3 E3 G3 C4 E4,C3 G3 Bb3 C4 E4,F2 F3 A3 C4 E4,F#2 C3 A3 C4 Eb4,Ab2 F3 B3 C4 D4,G2 F3 G3 B3 D4,G2 E3 G3 C4 E4,G2 D3 G3 C4 F4,
  G2 D3 G3 B3 F4,G2 Eb3 A3 C4 F#4,G2 E3 G3 C4 G4,G2 D3 G3 C4 F4,G2 D3 G3 B3 F4,C2 C3 G3 Bb3 E4`.split(',').map((bar) => bar.trim().split(/\s+/));
const figure = (pick) => prelude.map((bar) => times(2, pick(bar))).join(' | ');

// Beethoven, Für Elise
const call = 'E5:1 D#5', theme = 'E5:1 D#5 E5 B4 D5 C5 | A4:2 -:1 C4 E4 A4 | B4:2 -:1 E4 G#4 B4 | C5:2 -:1 E4 E5 D#5 |';
const reply = 'E5:1 D#5 E5 B4 D5 C5 | A4:2 -:1 C4 E4 A4 | B4:2 -:1 E4 C5 B4 |';
const middle = 'A4:2 -:1 B4 C5 D5 | E5:3 G4:1 F5 E5 | D5:3 F4:1 E5 D5 | C5:3 E4:1 D5 C5 | B4:2 E4:1 E5:3 | -:1 E5 E6 -:2 D#5:1 | E5:1 -:2 D#5:1 E5 D#5 |';
const rest = '-:6 |', am = 'A2:1 E3 A3 -:3 |', e7 = 'E2:1 E3 G#3 -:3 |';
const under = `${rest} ${am} ${e7} ${am} ${rest} ${am} ${e7}`, bridge = `${am} C3:1 G3 C4 -:3 | G2:1 G3 B3 -:3 | A2:1 E3 A3 -:3 | E2:1 E3 E4 -:3 | ${rest} ${rest}`;

// Beethoven, first bars of the Moonlight Sonata
const triplet = (text, n = 1) => times(n, text.split(' ').map((s) => s + ':1').join(' '));
const moon = [
  triplet('G#3 C#4 E4', 8), triplet('A3 C#4 E4', 2), triplet('A3 D4 F#4', 2), triplet('G#3 B#3 F#4'), triplet('G#3 C#4 E4'), triplet('G#3 C#4 D#4'), triplet('F#3 B#3 D#4'),
  triplet('E3 G#3 C#4'), triplet('G#3 C#4 E4', 3), triplet('G#3 D#4 F#4', 4), triplet('G#3 C#4 E4', 2), triplet('A3 C#4 F#4', 2), triplet('G#3 B3 E4', 2), triplet('A3 B3 D#4', 2), triplet('G#3 B3 E4', 4), 'E3+G#3+B3+E4:12',
].join(' ');

// Satie, Gymnopédie No. 1
const sway = 'G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2 |', walk = '-:1 F#5 A5 | G5 F#5 C#5 | B4 C#5 D5 | A4:3 |';

export const songs = {
  prelude: piece(0.215,
    [figure(([a]) => `${a}:8`) + ' | C2:16 | C2:16 | C2+C3:16', 0.5], [figure(([, b]) => `-:1 ${b}:7`) + ' | -:1 C3:15 | -:1 B2:15 | -:16', 0.42],
    [figure(([, , c, d, e]) => `-:2 ${c}:1 ${d} ${e} ${c} ${d} ${e}`) +
      ' | -:2 F3:1 A3 C4 F4 C4 A3 C4 A3 F3 A3 F3 D3 F3 D3 | -:2 G4:1 B4 D5 F5 D5 B4 D5 B4 G4 B4 D4 F4 E4 D4 | E4+G4+C5:16', 0.5, 1.6]),
  elise: piece(0.2,
    [`${call} ${theme} ${reply} A4:4 ${call} ${theme} ${reply} ${middle} ${theme} ${reply} A4:6`, 0.58, 1.5],
    [`-:2 ${under} A2:1 E3 A3 -:3 ${under} ${bridge} ${under} A2+E3+A3:6`, 0.4, 2.2]),
  moonlight: piece(0.36,
    [moon, 0.34, 1.8], ['C#2+C#3:12 B1+B2:12 A1+A2:6 F#1+F#2:6 G#1+G#2:12 C#2+C#3:12 B#1+B#2:12 C#2+C#3:6 F#1+F#2:6 B1+B2:12 E2+E3:12 E2+B2:12', 0.42],
    ['-:57 G#4:2.25 G#4:0.75 | G#4:9 G#4:2.25 G#4:0.75 | G#4:6 A4:6 | G#4:6 F#4:3 B4:3 | E4:12', 0.62]),
  gymnopedie: piece(0.78,
    [times(11, sway) + ' G2:1 B3+D4+F#4:2 D2+D3+A3+D4+F#4:3', 0.34, 1.3], [`-:12 ${walk} F#4:12 ${walk} F#4:12 ${walk}`, 0.58, 1.1]),
  canon: piece(0.27,
    [times(7, 'D3:4 A2 B2 F#2 G2 D2 G2 A2 |') + ' D2+D3:8', 0.46],
    [`-:32 | F#4:4 E4 D4 C#4 B3 A3 B3 C#4 | F#5+D5:4 E5+C#5 D5+B4 C#5+A4 B4+G4 A4+F#4 B4+G4 C#5+E4 |
      D5:2 F#5 A5 G5 F#5 D5 F#5 E5 D5 B4 D5 A5 G5 B5 A5 G5 |
      ${times(2, `A5:1 F#5:.5 G5 A5:1 F#5:.5 G5 A5 A4 B4 C#5 D5 E5 F#5 G5 | F#5:1 D5:.5 E5 F#5:1 F#4:.5 G4 A4 B4 A4 G4 A4 F#4 G4 A4 |
      G4:1 B4:.5 A4 G4:1 F#4:.5 E4 F#4 E4 D4 E4 F#4 G4 A4 B4 | G4:1 B4:.5 A4 B4:1 C#5:.5 D5 A4 B4 C#5 D5 E5 F#5 G5 A5 |`)}
      F#5+D5:4 E5+C#5 D5+B4 C#5+A4 B4+G4 A4+F#4 B4+G4 C#5+E4 | D5+A4+F#4:8`, 0.56, 1.3]),
  joy: piece(0.46,
    [`E4:1 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:.5 D4:2 | E4:1 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:.5 C4:2 |
      D4:1 D4 E4 C4 D4 E4:.5 F4 E4:1 C4 D4 E4:.5 F4 E4:1 D4 C4 D4 G3:2 | E5+E4:1 E5+E4 F5+F4 G5+G4 G5+G4 F5+F4 E5+E4 D5+D4 C5+C4 C5+C4 D5+D4 E5+E4 D5+D4:1.5 C5+C4:.5 C5+G4+E4+C4:4`, 0.62, 1.1],
    [`C3+G3:4 C3+G3 C3+E3 G2+G3 | C3+G3 C3+G3 C3+E3 G2+G3:2 C3+G3 | G2+B3:4 G2+B3 G2+B3 A2+A3:2 G2+B3 | C2+C3:2 G3 C3 G3 C2+C3 G3 G2+G3 C2+C3:4`, 0.42]),
};
