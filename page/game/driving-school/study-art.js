import { drawSign } from './signs.js';

// The rules use contextual, unlabelled diagrams. Each statement can be
// answered from its wording alone. Sign questions show the symbol itself.
function scene(c, { id, topic }) {
  c.scale(c.canvas.width / 200, c.canvas.height / 140);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const ink = '#24394c',
    tarmac = '#455363',
    cream = '#f7f4e9',
    mint = '#3be3bc',
    darkGreen = '#227c66',
    orange = '#ffa861';
  const blue = '#307aba',
    red = '#ee5555',
    glass = '#bde4ee',
    grass = '#a4c9a4',
    curb = '#d9d7ca',
    gold = '#ffce52';
  const half = Math.PI / 2;
  function rect(x, y, w, h, col, r = 0) {
    c.fillStyle = col;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function line(d, col, w = 2) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke(new Path2D(d));
  }
  function shape(d, col) {
    c.fillStyle = col;
    c.fill(new Path2D(d));
  }
  function dot(x, y, r, col) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = col;
    c.fill();
  }
  function ring(x, y, r, col, w) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  }
  function letters(text, x, y, size, color = cream) {
    c.fillStyle = color;
    c.textAlign = 'center';
    c.font = 'bold ' + size + 'px Arial, sans-serif';
    c.fillText(text, x, y);
  }
  function car(x, y, col, angle = 0, turn = 0, brakes = false) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    rect(-10, -19, 23, 44, '#0c22386b', 6);
    rect(-11, -21, 22, 42, col, 5);
    rect(-9, -13, 18, 27, ink, 5);
    rect(-7, -6, 14, 15, col, 3);
    for (const side of [-1, 1]) {
      rect(13 * side - 2, -11, 4, 3, col, 1);
      rect(side * 6 - 3, -20, 6, 3, side === turn ? orange : cream, 1);
      rect(side * 6 - 3, 17, 6, 3, brakes ? '#ff3030' : '#a33139', 1);
    }
    if (brakes) rect(-4, 12, 8, 2, '#ff3b37', 1);
    if (turn) {
      dot(turn * 10, -17, 4, '#ffbf42');
      dot(turn * 10, 17, 4, '#ffbf42');
    }
    c.restore();
  }
  function tree(x, y) {
    dot(x + 2, y + 4, 10, '#16282e34');
    dot(x, y, 10, darkGreen);
    dot(x - 2, y - 2, 8, '#50ae7a');
    dot(x - 4, y - 4, 4, '#80cf89');
  }
  function road() {
    rect(0, 0, 200, 140, grass);
    rect(40, 0, 120, 140, curb);
    rect(49, 0, 102, 140, tarmac);
    rect(53, 0, 2, 140, cream);
    rect(145, 0, 2, 140, cream);
    for (let i = 0; i < 140; i += 23) rect(99, i, 2, 14, cream);
    for (let i = 0; i < 3; i++) {
      tree(18, 18 + i * 49);
      tree(178, 24 + i * 46);
    }
  }
  function pedestrian(x, y, scale = 1, col = orange) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    rect(-6, -11, 13, 23, col, 5);
    dot(0, 0, 8, ink);
    dot(2, 0, 5, '#fed6ae');
    c.restore();
  }
  function bus(x, y, col) {
    rect(x - 14, y - 33, 30, 71, ink, 5);
    rect(x - 15, y - 36, 30, 70, col, 5);
    rect(x - 13, y - 32, 26, 9, ink, 2);
    rect(x - 13, y + 25, 26, 6, ink, 2);
    for (let i = 0; i < 2; i++) rect(x - 8, y - 17 + i * 19, 16, 13, '#ffffff64', 3);
    for (const s of [-1, 1]) rect(x + 12 * s - 1.5, y - 18, 3, 36, ink, 2);
  }
  function bicycle(x, y) {
    line('M' + x + ' ' + (y - 14) + 'v28', ink, 3);
    rect(x - 6, y - 9, 12, 2, cream, 1);
    rect(x - 6, y - 4, 12, 11, orange, 3);
    dot(x, y, 5, cream);
  }
  function crosswalk(y) {
    rect(49, y - 4, 102, 38, tarmac);
    for (let i = 0; i < 9; i++) rect(55 + i * 10.5, y, 6, 28, cream);
    rect(53, y + 38, 39, 3, cream);
  }
  function trainCrossing() {
    rect(0, 34, 200, 34, '#978f83');
    for (let x = 4; x <= 200; x += 10) rect(x, 35, 5, 31, '#665042');
    rect(0, 39, 200, 4, '#c5cbd0');
    rect(0, 59, 200, 4, '#c5cbd0');
    rect(51, 83, 42, 3, cream);
    car(73, 113, mint);
    const closed = id === 'railQueue';
    if (closed) {
      rect(38, 75, 56, 5, gold);
      for (let x = 41; x < 94; x += 10) rect(x, 75, 5, 5, ink);
    } else {
      rect(36, 73, 7, 32, gold);
      for (let y = 75; y < 104; y += 10) rect(36, y, 7, 5, ink);
    }
    dot(40, 76, 6, ink);
    dot(40, 76, 4, closed ? '#ff4141' : tarmac);
  }
  function carFront() {
    rect(0, 0, 200, 140, glass);
    rect(0, 77, 200, 63, '#8cb991');
    tree(9, 75);
    tree(188, 79);
    rect(0, 107, 200, 33, tarmac);
    rect(38, 102, 23, 26, ink, 6);
    rect(139, 102, 23, 26, ink, 6);
    line('M32 79L49 30Q51 21 62 21H138Q149 21 151 30L168 79Z', cream, 9);
    rect(18, 56, 164, 13, cream, 5);
    rect(29, 72, 142, 45, cream, 9);
    shape('M40 70L54 29Q56 25 62 25H138Q144 25 146 29L160 70Z', '#476477');
    for (const x of [73, 127]) {
      dot(x, 47, 12, '#e8b899');
      rect(x - 12, 35, 24, 9, ink, 6);
      rect(x - 17, 58, 34, 12, x === 73 ? mint : orange, 6);
      line(x === 73 ? 'M57 38L81 69' : 'M143 38L119 69', ink, 5);
    }
    ring(73, 69, 13, ink, 4);
    rect(57, 86, 86, 23, ink, 4);
    for (const x of [34, 145]) rect(x, 85, 21, 9, '#ffc45b', 4);
    rect(81, 95, 38, 14, cream, 2);
  }
  function sideView() {
    rect(0, 0, 200, 140, glass);
    dot(36, 28, 16, '#fff5b4');
    const crest = id === 'hillCrest';
    const edge = crest ? 'M-12 139Q116 25 204 48' : 'M-12 136L210 64';
    shape(edge + 'V161H-12Z', darkGreen);
    line(edge, tarmac, 28);
    line(edge, cream, 2);
    c.translate(crest ? 84 : 91, crest ? 55 : 87);
    c.rotate(crest ? -0.5 : -0.314);
    shape('M-33 3V-11L-25-15L-15-27H10L22-15L37-10V3Z', mint);
    shape('M-18-15L-11-24H8L17-15Z', ink);
    rect(1, -25, 3, 11, mint);
    rect(31, -8, 6, 4, cream);
    rect(-33, -8, 6, 5, red);
    for (const x of [-19, 21]) {
      dot(x, 1, 8, ink);
      dot(x, 1, 4, cream);
    }
  }
  function gearSelector() {
    const selected = id === 'autoStart' ? 0 : 3;
    rect(0, 0, 200, 140, ink);
    rect(49, 7, 102, 126, '#8393a2', 16);
    rect(54, 12, 92, 116, '#102337', 12);
    rect(94, 22, 18, 97, '#304860', 8);
    rect(100, 25, 6, 90, '#0c1426', 3);
    for (const [i, g] of ['P', 'R', 'N', 'D'].entries()) {
      const active = i === selected;
      letters(g, 73, 38 + 24 * i, 17, active ? mint : cream);
      rect(84, 31 + 24 * i, 7, 2, active ? mint : cream);
    }
    const y = selected * 24 + 32;
    rect(99, y - 8, 12, 20, '#a5b6c9', 5);
    rect(95, y - 15, 39, 30, '#607489', 10);
    rect(97, y - 15, 35, 25, '#dbe4e8', 9);
    rect(100, y - 14, 29, 20, ink, 7);
    if (id === 'holdBrake') {
      rect(158, 30, 30, 80, '#14202d', 8);
      for (let i = 0; i < 3; i++) dot(173, 45 + i * 25, 9, i ? ink : red);
    }
    if (id === 'creep') line('M170 97V47M159 59L170 47L181 59', mint, 5);
    if (id === 'selectDrive') line('M167 104V56M157 66L167 56L177 66M157 94L167 104L177 94', cream, 4);
  }
  function license() {
    rect(0, 0, 200, 140, '#305766');
    rect(25, 32, 158, 93, '#12344455', 8);
    rect(21, 25, 158, 93, cream, 8);
    rect(21, 45, 158, 16, '#139c86');
    rect(33, 68, 39, 40, '#c4e1e4', 3);
    dot(52.5, 82, 8, '#557b91');
    rect(39, 92, 27, 14, '#557b91', 7);
    for (let i = 0; i < 4; i++) rect(83, 71 + i * 10, i % 2 === 0 ? 72 : 49, 4, '#8aa3a7', 2);
    rect(33, 34, 59, 4, '#7c9398', 2);
    dot(159, 92, 17, '#ed685c');
    dot(159, 92, 14, cream);
    dot(159, 92, 12, '#ed685c');
    line('M152 92L157 97L166 87', cream, 3);
  }
  function keys() {
    ring(141, 49, 15, cream, 5);
    rect(136, 60, 11, 51, '#a5bbc9', 3);
    rect(129, 89, 11, 7, '#a5bbc9');
    rect(129, 101, 11, 10, '#a5bbc9');
    rect(124, 53, 35, 33, ink, 7);
    rect(132, 59, 19, 8, mint, 3);
    rect(132, 71, 19, 8, '#567090', 3);
  }

  function preparation() {
    if (id === 'license') return license();
    if (id === 'learner' || id === 'learnerPlates' || id === 'belts') {
      carFront();
      if (id === 'learnerPlates') {
        rect(74, 82, 52, 32, ink, 3);
        rect(76, 84, 48, 28, cream, 2);
        letters('仮免許', 100, 96, 11, ink);
        letters('練習中', 100, 108, 11, ink);
      } else if (id === 'belts') {
        line('M57 38L81 69M143 38L119 69', gold, 4);
      }
      return;
    }
    if (id === 'openDoor' || id === 'blindSpots' || id === 'moveOff') {
      road();
      if (id === 'blindSpots') {
        shape('M59 58L23 92V125L59 82M91 58L127 92V125L91 82', '#ffc148b0');
        pedestrian(107, 94, 0.65);
        car(75, 60, mint);
      } else {
        car(66, 50, mint, 0, id === 'moveOff' ? 1 : 0);
        if (id === 'openDoor') {
          line('M78 41L90 57', mint, 5);
          bicycle(87, 100);
        } else car(87, 115, cream);
      }
      return;
    }
    rect(0, 0, 200, 140, '#305766');
    if (id === 'medicine') {
      rect(38, 38, 52, 77, cream, 9);
      rect(43, 28, 42, 11, cream);
      rect(42, 23, 44, 13, orange, 3);
      rect(38, 53, 52, 40, mint);
      rect(60, 60, 8, 25, ink);
      rect(52, 68, 24, 8, ink);
      c.translate(138, 73);
      c.rotate(-0.6);
      rect(-12, -37, 24, 74, cream, 12);
      shape('M-12 0V-25A12 12 0 0 1 12-25V0Z', red);
      return;
    }
    if (id === 'alcohol' || id === 'lend') {
      rect(78, 58, 28, 32, glass, 7);
      rect(80, 64, 20, 20, '#305766', 4);
      rect(32, 38, 55, 78, cream, 8);
      rect(37, 54, 45, 57, orange, 6);
      rect(43, 57, 5, 44, gold, 3);
      for (let i = 0; i < 4; i++) dot(41 + i * 12, 41 - (i % 2) * 4, 10, cream);
      keys();
      if (id === 'lend') line('M99 22H151M139 14L151 22L139 30', mint, 3);
      return;
    }
    if (id === 'fatigue') {
      dot(55, 44, 26, gold);
      dot(66, 34, 24, '#305766');
      for (const [x, y] of [
        [96, 27],
        [115, 42],
        [151, 21],
        [171, 47],
      ])
        dot(x, y, 2.5, cream);
      rect(34, 74, 132, 45, ink, 11);
      line('M53 92Q67 106 81 92M119 92Q133 106 147 92', cream, 4);
      return;
    }
    if (id === 'phone') {
      rect(62, 10, 76, 120, ink, 12);
      rect(68, 16, 64, 99, glass, 6);
      line('M69 49H128M69 93H128M84 16V114M116 16V114', cream, 8);
      line('M84 105V49H116V33', blue, 4);
      dot(116, 33, 9, red);
      dot(116, 33, 4, cream);
      dot(100, 123, 4, '#7796a8');
      return;
    }
    if (id === 'childSeat') {
      rect(57, 12, 86, 111, '#70909b', 24);
      rect(66, 16, 68, 99, ink, 20);
      rect(53, 46, 17, 58, cream, 8);
      rect(130, 46, 17, 58, cream, 8);
      rect(53, 98, 94, 27, cream, 12);
      for (const x of [84, 116]) {
        rect(x - 4, 44, 8, 31, mint, 4);
        rect(x - 5, 35, 10, 15, cream, 4);
      }
      line('M82 57L99 86L118 57', mint, 6);
      rect(90, 78, 20, 18, orange, 5);
      return;
    }
    // Driving posture seen from the side.
    line('M39 38L55 110H111', ink, 18);
    dot(62, 31, 14, '#fed4af');
    line('M62 52L73 94H110L143 119', mint, 14);
    line('M67 53L96 69L124 56', '#fed4af', 8);
    line('M118 34L139 78', ink, 7);
    line('M129 56L157 42H189', ink, 9);
    line('M122 127H165', cream, 4);
  }
  if (topic === 'ready' || topic === 'departure') return preparation();
  if (topic === 'automatic') return gearSelector();
  if (id === 'hillStart' || id === 'hillCrest') return sideView();
  road();
  if (id === 'curveSpeed') {
    rect(0, 0, 200, 140, grass);
    const bend = 'M61 150V113Q61 48 123 48H210';
    line(bend, curb, 95);
    line(bend, tarmac, 85);
    c.setLineDash([13, 12]);
    line(bend, cream, 2);
    c.setLineDash([]);
    car(41, 114, mint);
    car(162, 69, cream, -half);
    tree(132, 114);
    tree(179, 124);
    tree(22, 19);
    return;
  }
  if (id === 'railStop' || id === 'railQueue' || id === 'railPass') {
    trainCrossing();
    if (id === 'railQueue') car(73, 4, cream);
    if (id === 'railPass') car(124, 98, orange, Math.PI);
    return;
  }
  if (id === 'roundabout') {
    rect(0, 0, 200, 140, grass);
    rect(70, 0, 60, 140, tarmac);
    rect(0, 40, 200, 60, tarmac);
    dot(100, 70, 66, tarmac);
    dot(100, 70, 26, grass);
    tree(100, 70);
    tree(13, 17);
    tree(189, 122);
    car(54, 70, mint);
    car(146, 70, cream, Math.PI);
    for (const v of [0, Math.PI]) {
      c.save();
      c.translate(100, 70);
      c.rotate(v);
      line('M-16-45Q0-50 16-45L9-55M16-45L5-40', cream, 3);
      c.restore();
    }
    return;
  }
  if (topic === 'junctions' || ['noCrosswalk', 'turnTiming', 'ambulance'].includes(id)) {
    const narrow = id === 'wideRoad',
      tall = id === 'ambulance';
    if (narrow) {
      rect(38, 0, 124, 140, grass);
      rect(66, 0, 68, 140, tarmac);
      rect(99, 0, 2, 140, cream);
    }
    const cy = tall ? 34 : 52,
      h = narrow ? 48 : tall ? 30 : 37;
    rect(0, cy - h - 6, 200, h * 2 + 12, curb);
    rect(0, cy - h, 200, h * 2, tarmac);
    rect(narrow ? 66 : 49, cy - h - 9, narrow ? 68 : 102, h * 2 + 18, tarmac);
    for (const x of [6, 26, 157, 177]) rect(x, cy - 1, 14, 2, cream);
    if (!['equalRoads', 'wideRoad', 'blindJunction'].includes(id)) rect(53, cy + h + 4, 38, 3, cream);
    const turn = id === 'turnLeft' || id === 'turnTiming' ? -1 : ['turnRight', 'oncoming'].includes(id) ? 1 : 0;
    car(narrow ? 83 : turn < 0 ? 70 : turn > 0 ? 83 : 73, tall ? 83 : 119, mint, 0, turn);
    if (id === 'turnLeft' || id === 'turnTiming') bicycle(52, 113);
    if (id === 'oncoming' || id === 'turnRight') car(125, 20, cream, Math.PI);
    if (id === 'equalRoads' || id === 'wideRoad') car(30, cy - h / 2, orange, half);
    if (id === 'blocked') {
      for (const y of [4, 50]) car(73, y, cream, 0, 0, true);
      car(21, 32, orange, half);
    }
    if (id === 'noCrosswalk') pedestrian(91, cy + h - 4);
    if (id === 'blindJunction') {
      for (const x of [0, 151]) {
        rect(x, cy + h + 4, 49, 50, '#838e93');
        rect(x + 5, cy + h + 9, 39, 43, '#a7b2b4');
      }
    }
    if (id === 'officer') {
      dot(100, 55, 21, blue);
      dot(100, 55, 12, ink);
      dot(100, 55, 10, cream);
      line('M86 55H71M114 55H129', blue, 9);
      for (const x of [69, 131]) dot(x, 55, 6, cream);
    }
    if (id === 'ambulance') {
      car(76, 133, cream);
      rect(64, 127, 24, 6, red, 2);
      rect(69, 114, 15, 4, red, 2);
      rect(74, 109, 5, 14, red, 2);
    }
    return;
  }

  if (id === 'sidewalk') {
    rect(0, 45, 46, 54, tarmac);
    rect(30, 0, 19, 140, curb);
    pedestrian(40, 32, 0.9);
    car(74, 107, mint, 0, -1);
    return;
  }
  if (id === 'schoolBus' || id === 'bus') {
    bus(68, 47, id === 'schoolBus' ? gold : cream);
    car(76, 116, mint);
    if (id === 'schoolBus') {
      pedestrian(43, 46, 0.66);
      pedestrian(43, 74, 0.61, blue);
    } else {
      dot(82, 19, 5, orange);
      dot(82, 77, 5, orange);
      dot(31, 39, 13, blue);
      rect(24, 31, 14, 15, cream, 3);
      rect(26, 33, 10, 7, blue);
    }
    return;
  }
  if (['hiddenCrossing', 'stoppedAtCrossing', 'crossingPass'].includes(id)) {
    crosswalk(17);
    if (id === 'hiddenCrossing') {
      rect(5, 42, 43, 13, '#9f9181', 2);
      rect(5, 40, 43, 7, '#d7c6ac', 2);
      pedestrian(33, 23, 0.78);
    } else {
      if (id === 'stoppedAtCrossing') {
        rect(53, 55, 94, 3, cream);
        rect(56, 62, 31, 53, cream, 4);
        rect(59, 67, 25, 12, ink, 3);
        rect(59, 85, 25, 20, '#c9d0d6');
        rect(59, 110, 6, 3, red);
        rect(78, 110, 6, 3, red);
        pedestrian(53, 36, 0.85);
        car(124, 114, mint);
        return;
      }
      car(73, 71, cream);
    }
    car(73, 120, mint);
    return;
  }
  if (topic === 'people') {
    car(79, 101, mint);
    pedestrian(57, 48, id === 'childAlone' ? 0.65 : 1);
    if (id === 'cane') line('M56 41L52 21', cream, 3);
    if (id === 'clearance') line('M67 40V54M67 47H93M93 40V54', gold, 2.6);
    car(123, 32, cream, Math.PI);
    return;
  }
  if (topic === 'speed') {
    car(75, 21, cream, 0, 0, id === 'hardBrake');
    car(75, 120, mint);
    line('M69 49H81M75 49V91M69 91H81', orange, 3);
    if (id === 'stopping') line('M68 65H82', gold, 3);
    if (id === 'hardBrake') line('M48 36L55 42M101 36L94 42', red, 3);
    if (id === 'safeLimit') {
      const g = c.createLinearGradient(0, 12, 0, 109);
      g.addColorStop(0, '#d0dde9fa');
      g.addColorStop(1, '#d0dde900');
      rect(0, 0, 200, 140, g);
    } else if (id === 'wetRoad') {
      for (let j = 0; j < 33; j++)
        line('M' + ((j * 91) % 212) + ' ' + ((j * 37) % 150) + 'l-6 12', '#b9dfffaf', 2);
    } else car(125, 48, orange, Math.PI);
    return;
  }
  if (id === 'island') {
    rect(86, 12, 28, 73, curb, 12);
    rect(89, 15, 22, 67, cream, 10);
    for (let j = 0; j < 5; j++) line('M92 ' + (27 + j * 11) + 'l16 -6', gold, 4);
    car(68, 113, mint);
    car(127, 40, orange, Math.PI);
    return;
  }
  if (id === 'obstruction') {
    rect(53, 24, 32, 51, cream, 5);
    rect(56, 31, 26, 11, ink, 3);
    rect(56, 48, 26, 21, '#b1c1cf');
    car(73, 113, mint);
    car(125, 34, orange, Math.PI);
    for (const x of [59, 82]) dot(x, 80, 4, orange);
    return;
  }
  if (id === 'leftSide') {
    car(75, 84, mint);
    car(125, 39, orange, Math.PI);
    return;
  }
  if (id === 'horn') {
    car(74, 108, mint);
    car(74, 32, cream);
    line('M92 86Q108 96 94 108M100 80Q124 97 102 114', gold, 4);
    return;
  }
  // Separate carriageway, both lanes travel up the page.
  for (const x of [74, 125]) line('M' + x + ' 31v-15l-6 7m6-7l6 7', '#ffffff85', 3);
  if (id === 'laneDivider') rect(98, 0, 4, 140, gold);
  if (id === 'passed') {
    car(75, 99, mint);
    car(124, 69, orange);
    return;
  }
  if (id === 'cancel') {
    car(75, 83, cream);
    car(124, 51, mint, 0, 1);
    return;
  }
  car(75, 109, mint, 0, ['twoLanes', 'laneDivider'].includes(id) ? 0 : 1);
  if (id === 'passingCheck' || id === 'passingSide') car(75, 54, cream);
  if (id === 'merging' || id === 'laneTiming') car(125, id === 'merging' ? 116 : 70, orange);
}

const drawings = new Map();
export function illustration(card, lang, small = false) {
  const sign = !!card.alt;
  const key = card.id;
  if (!drawings.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = sign ? 384 : 500;
    canvas.height = sign ? 384 : 350;
    const c = canvas.getContext('2d');
    if (sign) drawSign(c, card.id);
    else scene(c, card);
    drawings.set(key, canvas.toDataURL());
  }
  const img = document.createElement('img');
  img.src = drawings.get(key);
  img.alt = sign && !small ? card.alt[lang] : '';
  img.className = sign ? 'roadSymbol' : 'trafficScene';
  img.draggable = false;
  return img;
}
