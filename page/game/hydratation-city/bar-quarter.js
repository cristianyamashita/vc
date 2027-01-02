// The quarter of the bars in Central: five large ones looking at the river, the
// pedestrian streets of Asiatown behind them (blocks 2 to 4) and the western street
// beside the lookout tower (blocks 6 and 7). One plan for walking, driving, the map,
// the seats, the guests and the drawing of bar-quarter-view.js. No Three.js and no
// world.js, which imports it: the room server runs it too.
// A bar is measured from the middle of its front: `u` along it and `v` inwards.
const { PI, abs, atan2, floor, hypot, max, min, sign } = Math;

// What each kitchen sells. The prices are in `barPrices` of core.js.
export const menus = {
  izakaya: ['beer', 'yakitori', 'fries', 'friedChicken'],
  ramen: ['beer', 'ramen', 'gyoza'],
  sushi: ['beer', 'sushi'],
  china: ['beer', 'gyoza', 'ramen', 'friedChicken'],
  pub: ['beer', 'burger', 'fries', 'friedChicken'],
  pizza: ['beer', 'pizza', 'fries'],
};
// The large ones, from the avenue to the south: name, second line of the sign, kitchen
const large = [
  ['TSUBOHACHI', 'つぼ八', 'izakaya', 0xff9149],
  ['TORIKIZOKU', '鳥貴族', 'izakaya', 0xff5687],
  ['HYDRATATION DEPARTMENT', '水分補給部', 'pub', 0x54ece4],
  ['KAWABATA', '川端酒場', 'sushi', 0x7fb4ff],
  ['DRAGÃO DOURADO', '金龍飯店', 'china', 0xffc93d],
];
const asian = `
HAYASHI|焼き鳥 林|izakaya
MENYA KAZE|麺屋 風|ramen
MINATO|居酒屋 みなと|izakaya
LÓTUS VERMELHO|紅蓮飯店|china
SUSHI UMI|鮨 海|sushi
KITSUNE|酒場 きつね|izakaya
CASA DO BAMBU|竹之家|china
TANUKI|たぬき横丁|izakaya
RAMEN GORO|らーめん 五郎|ramen
LUA DE JADE|玉月楼|china
AKARI|立ち飲み あかり|izakaya
GYOZA KING|餃子大王|china
SAKURA|小料理 さくら|izakaya
MARU|鮨 まる|sushi
OITO TESOUROS|八宝酒家|china
HOTARU|居酒屋 ほたる|izakaya
TONKOTSU 9|豚骨 九番|ramen
YUKI NO YADO|雪の宿|izakaya
PANDA BAR|熊猫酒吧|china
DAIKICHI|大吉 串焼き|izakaya
KOI|鯉 すし処|sushi
GRANDE MURALHA|長城飯店|china
NEKO|バー ねこ|izakaya
SHOYU TEI|醤油亭|ramen
KUMO|雲 日本酒|izakaya
VENTO LESTE|東風小館|china
ISHIDA|石田 炉端焼き|izakaya
TAIYO|太陽食堂|ramen
PÉROLA NEGRA|黒珍珠|china
MATSURI|祭 大衆酒場|izakaya
FUGU|ふぐ 次郎|sushi
NOITE DE XANGAI|上海之夜|china
ODEN YA|おでん屋|izakaya
TSURU|鶴 横丁酒場|izakaya
MISO KAI|味噌会|ramen
FÊNIX|鳳凰楼|china
HASHI|立呑 はし|izakaya
TORA|虎 ホルモン|izakaya
WASABI|鮨 わさび|sushi
DIM SUM 88|點心八八|china
ONI|鬼 酒場|izakaya
KAMOME|かもめ 食堂|ramen
CHÁ E BRASA|茶炉酒家|china
FUJI|富士 居酒屋|izakaya
RYOKO|涼子 バー|izakaya
WOK 24|二十四鍋|china
SOBA MORI|そば 森|ramen
UZU|渦 酒と肴|izakaya
NINE LIVES|九命猫|china
TAKOYA|たこ家|izakaya
IKURA|いくら 鮨|sushi
GINZA 5|銀座五番|izakaya
SETE MARES|七海酒樓|china
MOGURA|もぐら 地酒|izakaya
CHASHU|叉焼軒|ramen
HANABI|花火 ビアホール|izakaya
LANTERNA|紅灯籠|china
OKINAWA|沖縄 泡盛|izakaya
KABUTO|兜 焼肉|izakaya
BONSAI|盆栽 バー|izakaya
TIGRE BRANCO|白虎餐廳|china
SHIO|塩らーめん|ramen
NAMI|波 刺身|sushi`.trim().split('\n').map((r) => r.split('|'));
const western = `
THE ANCHOR|PUB · EST. 1926|pub
NONNA ROSA|TRATTORIA|pizza
BRASA 21|STEAKHOUSE|pub
LA BODEGA|TAPAS Y VINO|pizza
COPPER FOX|CRAFT BEER|pub
CAFÉ DE PARIS|BISTROT|pizza
ROUTE 9|BURGERS & SHAKES|pub
DUBLIN ROW|IRISH PUB|pub
FORNO SETE|PIZZERIA|pizza
BOTECO DO RIO|CHOPP GELADO|pub
OLIVA|CUCINA & VINO|pizza
MAGNÓLIA|COCKTAILS|pub
TEXAS SMOKE|BARBECUE|pub
LISBOA 1755|PETISCOS|pizza
THE LOOKOUT|ROOFTOP BEER|pub
VIA VENETO|RISTORANTE|pizza
RED DOOR|JAZZ BAR|pub
BRAUHAUS|BIER & BREZEL|pub`.trim().split('\n').map((r) => r.split('|'));
const glows = [0xff5a4a, 0xffb347, 0xff5687, 0x54ece4, 0xffd94a, 0x8fd46a, 0x7fb4ff, 0xff8a3c];

const span = (x0, x1, z0, z1) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 });
const among = (o, x, z, r = 0) => abs(x - o.x) < o.w / 2 + r && abs(z - o.z) < o.d / 2 + r;

// ------------------------------------------------------------------- The bars
export const headroom = 4.3; // below the upper floors
export const bars = [];
// A row of them along one side of a block. `at` is the line of the fronts, `from` and
// `to` the two ends of the row, and (nx, nz) the way the fronts look.
function row(block, nx, nz, at, from, to, count, d, more) {
  const w = (to - from) / count;
  for (let i = 0; i < count; i++) {
    const along = from + w * (i + 0.5), fx = nx ? at : along, fz = nx ? along : at, west = block.style === 'west';
    const list = west ? western : asian, n = list.used = (list.used ?? -1) + 1;
    const [name, second, kitchen] = more?.big ? large[more.big - 1] : list[n % list.length];
    const side = more?.side ?? (i % 2 ? 1 : -1);
    bars.push({
      id: bars.length, block, name, second, kitchen, west, color: more?.big ? large[more.big - 1][3] : glows[(n * 3) % glows.length],
      fx, fz, nx, nz, w, d, x: fx - (nx * d) / 2, z: fz - (nz * d) / 2, W: nx ? d : w, D: nx ? w : d,
      big: !!more?.big, gate: more?.big ? 2 : 1, door: more?.big ? 0 : side * (w / 2 - 1.75),
      // Some have a counter in the window, with stools on the street, and the others a table.
      hatch: !more?.big && i % 2 === 0,
    });
  }
}
// `top` in metres above the avenue. `roof` picks the edge of the roof.
export const blocks = [];
const block = (id, style, x0, x1, z0, z1, top, roof) => (blocks.push({ id, style, ...span(x0, x1, z0, z1), top, roof, way: id === '3' || id === '6' ? [0, 1] : id === '7' ? [0, -1] : [1, 0] }), blocks.at(-1));

// `way` is where the ladder to the roof is not: see homeLadders in roofs.js.
// Machines, tanks and stairs up there
export const roofTops = (b) => {
  const list = [], long = b.d > b.w, n = max(1, floor((long ? b.d : b.w) / 12));
  for (let i = 0; i < n; i++) {
    const along = ((i + 0.5) / n - 0.5) * (long ? b.d : b.w), across = (i % 2 ? 1 : -1) * (long ? b.w : b.d) * 0.16, kind = ['plant', 'tank', 'hut'][i % 3], size = { plant: [3.2, 1.8, 1.4], tank: [2, 2, 2.4], hut: [3, 2.6, 2.5] }[kind];
    list.push({ kind, x: b.x + (long ? across : along), z: b.z + (long ? along : across), w: long ? size[1] : size[0], d: long ? size[0] : size[1], h: size[2] });
  }
  return list;
};

// 1 · The river front: five bars with a passage between each two
export const river = { front: 96, back: 113, from: 20, pitch: 31, w: 28 };
large.forEach((_, i) => {
  const z = river.from + i * river.pitch, b = block('1' + 'abcde'[i], i === 4 ? 'china' : 'japan', river.front, river.back, z, z + river.w, [9.2, 12.2, 9.8, 12.4, 10.4][i], i === 4 ? 'green' : 'dark');
  row(b, -1, 0, river.front, z, z + river.w, 1, river.back - river.front, { big: i + 1 });
});
// The list of names is not for them.
delete asian.used;
// 2 · Between the two pedestrian streets, with bars on both sides
for (const [id, z0, z1, top, roof] of [['2a', 20, 79, 12.6, 'dark'], ['2b', 82, 141, 15.4, 'red']]) {
  const b = block(id, roof === 'red' ? 'china' : 'japan', 120, 141, z0, z1, top, roof);
  row(b, -1, 0, 120, z0, z1, 7, 10.5);
  row(b, 1, 0, 141, z0, z1, 7, 10.5);
}
row(block('2c', 'japan', 120, 130.5, 144, 172, 9.6, 'dark'), -1, 0, 120, 144, 172, 3, 10.5);
// 3 · On the avenue, and on both streets behind it
{
  const b = block('3', 'china', 147, 185, 20, 40, 16.2, 'green');
  row(b, -1, 0, 147, 20, 40, 2, 9);
  row(b, 0, -1, 20, 156, 185, 3, 10, { side: 1 });
  row(b, 0, 1, 40, 156, 185, 3, 10);
}
// 4 · On the avenue V9 and on the pedestrian street
{
  const b = block('4', 'japan', 147, 185, 45, 136, 18.6, 'dark');
  row(b, -1, 0, 147, 45, 136, 11, 10);
  row(b, 0, -1, 45, 157, 185, 3, 10);
  row(b, 1, 0, 185, 55, 136, 10, 10);
  b.core = span(157, 175, 55, 136);
}
// 6 and 7 · The western street
{
  const b = block('6', 'west', 126, 184, -135, -112, 13.4, 'brick');
  row(b, 0, 1, -112, 126, 184, 7, 11);
  b.core = span(126, 184, -135, -123);
  const c = block('7', 'west', 126, 184, -105, -74, 12.2, 'cream');
  row(c, 0, -1, -105, 126, 184, 7, 11);
  row(c, -1, 0, 126, -94, -74, 2, 10);
  row(c, 1, 0, 184, -94, -74, 2, 10);
  c.core = span(136, 174, -94, -74);
}
export const venues = bars.filter((b) => b.big);
// From the measures of a bar to those of the world
export const spot = (b, u, v) => ({ x: b.fx - b.nx * v - b.nz * u, z: b.fz - b.nz * v + b.nx * u });
export const inwards = (b) => atan2(-b.nz, -b.nx);
const local = (b, x, z) => ({ u: (z - b.fz) * b.nx - (x - b.fx) * b.nz, v: -(x - b.fx) * b.nx - (z - b.fz) * b.nz });
const box = (b, u, v, w, d, more) => ({ ...spot(b, u, v), w: b.nx ? d : w, d: b.nx ? w : d, y: 0, ...more });

// ------------------------------------------------------------ The paved ground
// Cars stay out of all this. `style` is the pattern of the paving.
export const areas = [
  { ...span(82, 141, 15.2, 184.5), style: 'asia' },
  { ...span(141, 185.8, 15.2, 141.5), style: 'asia' },
  { ...span(82, 185.8, -137.5, -70.4), style: 'west' },
];
export const paved = (x, z, r = 0) => areas.some((o) => among(o, x, z, r));
const near = (x, z, r = 0) => x > 60 - r && x < 190 + r && z > -190 - r && z < 190 + r;
export const noCars = (x, z, r) => near(x, z, r) && paved(x, z, r);

// The floor of each bar is level with the street at its door.
let levelled = false;
export function level(natural) {
  levelled = true;
  for (const b of bars) {
    const q = spot(b, b.door, -0.3);
    b.y = natural(q.x, q.z);
  }
  for (const b of blocks) b.y = min(...bars.filter((o) => o.block === b).map((o) => o.y));
  for (const list of [walls, tables, seats, decor]) for (const o of list) o.y = o.of !== undefined ? bars[o.of].y : natural(o.x, o.z);
}
const at = (x, z) => bars.find((b) => abs(x - b.x) < b.W / 2 && abs(z - b.z) < b.D / 2);
export function quarterGround(x, z, land, natural) {
  if (x < 96 || x > 185 || z < -136 || z > 172) return land;
  if (!levelled) level(natural);
  return at(x, z)?.y ?? land;
}

// --------------------------------------------------------- Walls and furniture
// Everything solid. `of` is the bar it belongs to, `tall` what hides the camera.
export const walls = [], tables = [], seats = [], decor = [];
const wall = (b, u, v, w, d, more) => walls.push(box(b, u, v, w, d, { of: b.id, cover: headroom, tall: true, ...more }));
const low = (b, u, v, w, d, cover, more) => walls.push(box(b, u, v, w, d, { of: b.id, cover, ...more }));
const facing = (b, du, dv) => atan2(-b.nz * dv + b.nx * du, -b.nx * dv - b.nz * du);
// Somebody sits at (u, v) and looks along (du, dv).
const seat = (b, u, v, du, dv, high, table) => seats.push({ ...spot(b, u, v), y: 0, of: b.id, a: facing(b, du, dv), seat: high, kind: high > 0.7 ? 'stool' : 'chair', ...(table && { table }) });
function table(b, u, v, kind, out) {
  const high = kind === 'high', size = high ? 0.7 : 0.85;
  tables.push({ ...spot(b, u, v), y: 0, ...(out ? { on: b.id } : { of: b.id }), kind, out: !!out, west: b.west });
  const o = box(b, u, v, size, size, { cover: high ? 1.06 : 0.75 });
  if (!out) o.of = b.id;
  walls.push(o);
  if (high) return;
  for (const s of [-1, 1]) {
    seat(b, u + s * 0.83, v, -s, 0, 0.475, { at: 0.42, high: 0.275 });
    if (out) delete seats.at(-1).of;
  }
}
for (const b of bars) {
  const { w, d, door, gate } = b, L = w / 2, t = 0.2;
  for (const s of [-1, 1]) wall(b, s * (L - t / 2), d / 2, t, d, { side: true });
  // The front, with its window, on both sides of the door
  for (const [a, c] of [[-L, door - gate], [door + gate, L]]) if (c - a > 0.3) wall(b, (a + c) / 2, 0.12, c - a, 0.24, { front: true });
  if (b.big) {
    // One walks through, from the river to the street behind.
    for (const s of [-1, 1]) wall(b, s * (L + 1.3) / 2, d - 0.1, L - 1.3, t, { rear: true });
    for (const s of [-1, 1]) {
      low(b, s * 8, -1.2, 10, 0.9, 1.18, { bar: true });
      for (let i = 0; i < 6; i++) seat(b, s * (4.2 + i * 1.5), -2, 0, 1, 0.955, { at: 0.35, high: 0.225 });
      // Standing tables close to the door, and tables with a parasol towards the river
      for (const u of [5, 9, 12.6]) table(b, s * u, -4.7, 'high', true), table(b, s * u, -8, 'parasol', true);
    }
    low(b, -8, d - 3, 9.4, 0.8, 1.18, { bar: true });
    low(b, -8, d - 0.55, 9.4, 0.6, 2.9, { shelf: true });
    for (let i = 0; i < 7; i++) seat(b, -11.6 + i * 1.2, d - 3.95, 0, 1, 0.8, { at: 0.4, high: 0.38 });
    for (const u of [-10.5, -6]) table(b, u, 4.4, 'low');
    for (const u of [5.2, 10.5]) for (const v of [4, 8.4, 12.8]) table(b, u, v, 'low');
    continue;
  }
  wall(b, 0, d - 0.1, w, t, { rear: true });
  const s = -sign(door), W = w - 2.8;
  low(b, 0, d - 2.5, W, 0.7, 1.12, { bar: true });
  low(b, 0, d - 0.5, W, 0.5, 2.6, { shelf: true });
  for (let i = 0, n = floor(W / 0.9); i < n; i++) if (abs(i - (n - 1) / 2) > 0.6) seat(b, (i - (n - 1) / 2) * 0.9, d - 3.25, 0, 1, 0.8, { at: 0.35, high: 0.32 });
  for (const v of [2.3, 4.5]) table(b, s * (w / 4 - 0.1), v, 'low');
  if (b.hatch) {
    for (let i = 0; i < 4; i++) {
      seat(b, s * (w / 2 - 1 - i * 0.95), -0.62, 0, 1, 0.8, { at: 0.3, high: 0.3 });
      delete seats.at(-1).of;
    }
  } else table(b, s * (w / 2 - 2.1), -1, b.west ? 'low' : 'high', true);
}
for (const b of blocks) if (b.core) walls.push({ ...b.core, y: 0, cover: headroom, tall: true });

// ------------------------------------------------------------- On the streets
// Bollards where a car could come in
const post = (x, z) => walls.push({ x, z, y: 0, w: 0.24, d: 0.24, cover: 0.9, bollard: true });
const line = (x0, z0, x1, z1) => { const n = Math.ceil(hypot(x1 - x0, z1 - z0) / 1.9); for (let i = 0; i <= n; i++) post(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n); };
line(83.5, 16, 95, 16); line(114, 16, 119, 16); line(142, 16, 146, 16);
line(185.3, 41, 185.3, 44); line(185.3, 137, 185.3, 141); line(77, 184, 141, 184);
line(185.3, -111, 185.3, -106); line(83, -137, 125, -137);
const thing = (kind, x, z, w, d, cover, more) => {
  decor.push({ kind, x, z, y: 0, w, d, ...more });
  if (cover) walls.push({ x, z, y: 0, w, d, cover });
};
// The gates of Asiatown. Their posts are at the corners of the blocks.
export const gates = [
  { x: 116.5, z: 18.6, wide: 7.6, along: 'x', text: '飲み屋横丁', sub: 'RUA DOS BARES' },
  { x: 116.5, z: 175, wide: 7.6, along: 'x', text: '飲み屋横丁', sub: 'RUA DOS BARES' },
  { x: 144, z: 18.6, wide: 6.6, along: 'x', text: '亞洲城', sub: 'ASIATOWN' },
  { x: 184.6, z: 42.5, wide: 5.6, along: 'z', text: '亞洲城', sub: 'ASIATOWN' },
];
for (const g of gates) for (const s of [-1, 1]) {
  const x = g.x + (g.along === 'x' ? (s * g.wide) / 2 : 0), z = g.z + (g.along === 'z' ? (s * g.wide) / 2 : 0);
  walls.push({ x, z, y: 0, w: 0.5, d: 0.5, h: 6, cover: 6 });
}
// Strings of lanterns or bulbs from one side to the other: [x, z, x, z]
export const strings = [];
for (let z = 24; z < 172; z += 6.5) strings.push({ a: [113, z], b: [120, z], lanterns: true });
for (let z = 24; z < 136; z += 6.5) strings.push({ a: [141, z], b: [147, z], lanterns: true });
for (let x = 150; x < 184; x += 5.5) strings.push({ a: [x, 40], b: [x, 45], lanterns: true });
for (let x = 129; x < 184; x += 5) strings.push({ a: [x, -112], b: [x + 2.5, -105] });
for (const b of blocks) if (b.id[0] === '1') {
  for (const k of [-0.36, -0.12, 0.12, 0.36]) strings.push({ a: [96, b.z + k * b.d], b: [85.2, b.z + k * b.d], lanterns: b.style !== 'west', far: true });
}
// Vending machines and plants at the blind walls of the large bars, towards the street behind
for (const b of venues) for (const [u, kind] of [[-12, 'machine'], [-10.7, 'machine'], [-5, 'plant'], [5, 'plant'], [9, 'crates'], [12.5, 'plant']]) {
  const q = spot(b, u, b.d + 0.45);
  thing(kind, q.x, q.z, 0.8, kind === 'machine' ? 1 : 0.8, kind === 'machine' ? 1.9 : 0.9, { a: 0 });
}
// The small square at the end of block 2
for (const [x, z] of [[133.5, 149], [137.5, 154], [133.5, 160], [137.5, 166]]) {
  tables.push({ x, z, y: 0, kind: 'high', out: true });
  walls.push({ x, z, y: 0, w: 0.7, d: 0.7, cover: 1.06 });
}
// Between the lookout tower, the skate park and the western street
for (const [x, z] of [[88, -104], [88, -117], [88, -130], [98, -130], [108, -130], [118, -130], [104, -117], [114, -117]]) thing('planter', x, z, 2.4, 1.2, 0.62);
for (const [x, z, a] of [[98, -117, 0], [109, -117, PI], [98, -124, PI / 2], [108, -124, PI / 2], [118, -124, PI / 2]]) {
  const across = abs(Math.sin(a)) > 0.5;
  thing('bench', x, z, across ? 2.4 : 0.62, across ? 0.62 : 2.4, 0.46, { a });
}
export const benches = decor.filter((o) => o.kind === 'bench').map(({ x, z, a }) => ({ x, z, a, seat: 0.47, places: [-0.75, 0, 0.75] }));
// Trees with a ring of stone, for roadside.js
export const trees = [
  ...venues.flatMap((b) => [-13.9, -7, 0, 7].map((u, i) => ({ ...spot(b, u, -11.2), k: 0.72 + (i % 3) * 0.06, flower: i % 2 === 0 }))),
  ...[[135.5, 146], [135.5, 170], [124, -117], [124, -130], [93, -124], [103, -109], [114, -106]].map(([x, z], i) => ({ x, z, k: 0.8, flower: i < 2 })),
];

// ------------------------------------------------------------------- Questions
// The bar somebody is in, or whose terrace or door they are at
export function barAt(p) {
  if (p.floor !== 'G' || !near(p.x, p.z)) return;
  let best, least = Infinity;
  for (const b of bars) {
    const { u, v } = local(b, p.x, p.z), out = b.big ? 10.5 : 2;
    if (abs(u) > b.w / 2 || v < -out || v > b.d || p.y > b.y + headroom) continue;
    // At a small one, only those at the door are on their way in.
    if (!b.big && v < 0 && abs(u - b.door) > 1.4) continue;
    if (abs(v) < least || v > 0) (best = b), (least = v > 0 ? -1 : abs(v));
  }
  return best;
}
export const barRoom = (p) => {
  const b = barAt(p);
  return b && local(b, p.x, p.z).v > 0 ? b : undefined;
};
export const atDoor = (b, p) => abs(local(b, p.x, p.z).u - b.door) <= (b.big ? 0.6 : 1);
export const barInside = (b) => ({ ...spot(b, b.door, b.big ? 6.2 : 1.9), a: inwards(b) });
export const barOutside = (b) => ({ ...spot(b, b.door, b.big ? -2.6 : -1.1), a: inwards(b) + PI });
// What comes between the camera and whoever is in there
const tall = walls.filter((o) => o.tall);
export function barHides(x, y, z, r = 0.17) {
  if (!near(x, z) || !blocks.some((b) => among(b, x, z, 0.5))) return false;
  const b = at(x, z);
  return (b && y > b.y + headroom - 0.25 && y < b.block.top) || tall.some((o) => y < o.y + headroom + 0.3 && among(o, x, z, r));
}

// ------------------------------------------------------------------ The guests
// Two at a table, face to face, for core.js
export const guests = [];
const pair = (first, o, along) => {
  for (const s of [-1, 1]) guests.push({ id: first + (s > 0 ? 1 : 0), x: o.x + (along ? 0 : s * 0.8), z: o.z + (along ? s * 0.8 : 0), a: along ? (s > 0 ? -PI / 2 : PI / 2) : s > 0 ? PI : 0 });
};
{
  const big = tables.filter((o) => o.kind === 'high' && o.on !== undefined && bars[o.on].big), other = tables.filter((o) => o.kind === 'high' && !(o.on !== undefined && bars[o.on].big));
  // Three of the six tables of each large one
  big.filter((_, i) => i % 2 === 0).forEach((o, i) => pair(100 + 2 * i, o, true));
  // One table of every four stays free for the players.
  other.filter((_, i) => i % 4 !== 3).forEach((o, i) => pair(500 + 2 * i, o, o.on === undefined || !!bars[o.on].nx));
}
// Behind the counter: two in each large bar, one in every other small one. The ids go in
// fours because the second pair of every four has a chat going on.
for (const b of bars) {
  if (!b.big && b.id % 2) continue;
  for (const u of b.big ? [-10.4, -5.8] : [0.7]) guests.push({ id: 600 + 4 * guests.filter((o) => o.serves).length, serves: true, ...spot(b, u, b.d - (b.big ? 1.7 : 1.45)), a: inwards(b) + PI });
}
// Those who walk up and down the pedestrian streets, as in `strolls` of pier.js
export const alleys = [
  { axis: 'z', start: 21, end: 178, middle: 116.5, out: 1 },
  { axis: 'z', start: 21, end: 139, middle: 144, out: 1 },
  { axis: 'x', start: 127, end: 183, middle: -108.5, out: 1 },
  { axis: 'z', start: 18, end: 180, middle: 84, out: -1 },
];
export const walkers = [[0, 0.1, 1], [0, 0.35, -1], [0, 0.6, 1], [0, 0.85, -1], [1, 0.2, 1], [1, 0.5, -1], [1, 0.8, 1], [2, 0.2, 1], [2, 0.5, -1], [2, 0.8, 1], [3, 0.3, 1], [3, 0.7, -1]];
