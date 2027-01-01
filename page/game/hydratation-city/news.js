// The newsroom. It watches the game without changing anything in it, keeps how many
// things of each kind happened on each real day, and puts them together with what is
// new in the game. A day without any of the two has no edition. The sentences are
// written when somebody reads, so they follow the language. No DOM here.
import { districtAt } from './districts.js';
import { horizontalAt, verticalAt } from './street-names.js';
import { happenings } from './news-stories.js';
import { updates } from './news-updates.js';

export const newsKey = 'vc.hydratationCity.news.v1', keptEditions = 20;
const { abs, hypot, round } = Math;
const second = 30;

// The player's own calendar day.
export const dayOf = (d = new Date()) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

// `days` has { kind: { n, street, district, car } } for each date, and `read` the last
// edition that was opened. Another window may write too, so every change reads first.
export function newsArchive(store = globalThis.localStorage, today = dayOf) {
  const load = () => {
    try {
      const data = JSON.parse(store.getItem(newsKey));
      if (data && typeof data.days === 'object' && data.days) return data;
    } catch {
      // Unreadable, so the archive starts again.
    }
    return { days: {}, read: '' };
  };
  const write = (data) => {
    try {
      store.setItem(newsKey, JSON.stringify(data));
    } catch {
      // A full storage must not stop the game.
    }
  };
  const all = () => editions(load().days, today());
  const mark = ([last]) => (last ? last.date + ':' + last.stories.length : '');
  return {
    editions: all,
    note(kind, detail = {}, n = 1) {
      const data = load(), day = (data.days[today()] ??= {});
      day[kind] = { n: (day[kind]?.n || 0) + n, ...detail };
      for (const old of Object.keys(data.days).sort().slice(0, -keptEditions)) delete data.days[old];
      write(data);
    },
    unread: () => mark(all()) !== load().read,
    markRead() {
      const data = load();
      data.read = mark(all());
      write(data);
    },
  };
}

// The newest first. What is dated in the future waits for its day.
export function editions(days, today, news = updates) {
  const dates = new Set([...Object.keys(days), ...news.map((d) => d.date)]);
  return [...dates].filter((date) => date <= today).sort().reverse()
    .map((date) => ({ date, stories: storiesOf(days[date], news.find((d) => d.date === date)) }))
    .filter(({ stories }) => stories.length)
    .slice(0, keptEditions);
}
function storiesOf(day = {}, news) {
  const list = (news?.stories ?? []).map((s, i) => ({ ...s, section: 'updates', weight: i ? 30 : 50 }));
  for (const [kind, facts] of Object.entries(day)) {
    const { section, art, lines } = happenings[kind] ?? {};
    const line = lines?.findLast(([least]) => facts.n >= least);
    if (line) list.push({ kind, section, art, facts, weight: line[1], title: line[2], text: line[3] });
  }
  return list.sort((a, b) => b.weight - a.weight);
}

// Where something happened, as the plates say it. The river takes the place of a street.
export function whereIs(x, z) {
  const district = districtAt(x, z)?.name;
  if (!district) return {};
  const v = round(x / 200) * 200, h = round(z / 200) * 200;
  return { district, street: v && abs(x - v) < abs(z - h) ? verticalAt(x) : horizontalAt(z) };
}
// `language` is 0, 1 or 2, as in every list of texts.
export const placeText = ({ district, street }, language) => district
  ? [`on ${street} Street in ${district}`, `na Rua ${street}, em ${district}`, `${district}地区の${street}通り`][language]
  : ['on the outskirts of the city', 'nos arredores da cidade', '市の郊外'][language];
export const tell = (texts, facts, language, modelName = (type) => type) => texts[language]
  .replaceAll('{n}', facts?.n)
  .replaceAll('{place}', () => placeText(facts ?? {}, language))
  .replaceAll('{car}', () => (facts?.car ? modelName(facts.car) : ['unknown', 'desconhecido', '不明'][language]));

// ------------------------------------------------------------- What happens
const counted = ['people', 'officers', 'theft', 'robbery', 'assault', 'trespass', 'policeCars', 'cars', 'city'];
const moment = (w, p, c) => ({
  id: p.id, tick: w.tick, charges: Object.fromEntries(counted.map((kind) => [kind, p.charges?.[kind]?.n || 0])),
  escaped: p.escapedAt, fined: p.fined?.at, exit: p.arrest?.stage ? undefined : p.arrest?.exitUntil, hospital: !!p.hospitalUntil, fell: p.airCrash,
  homes: (p.homes?.length || 0) + (p.deeds?.length || 0), racing: p.activity?.kind === 'nightRace', result: p.missionResult?.at, cup: p.cupResult?.at,
  alarm: w.alarm, heist: p.heist?.at, acquitted: p.acquittal?.at, car: c?.id, impact: c?.impact?.tick,
});

// Compares two looks at the game, a few per second. The first look at a city, or at
// another player, only tells where the counting starts.
export function reporter(note) {
  let was, bumped = -Infinity, traffic = jams();
  return (w, p, c, shared = false) => {
    const now = moment(w, p, c), old = was;
    was = now;
    if (!old || old.id !== now.id || now.tick < old.tick) {
      bumped = -Infinity;
      traffic = jams();
      return;
    }
    if (now.tick === old.tick) return;
    const here = whereIs(p.x, p.z);
    const since = (key) => now[key] !== undefined && now[key] !== old[key];
    for (const kind of counted) {
      // Paying the bill starts the account again.
      const more = now.charges[kind] - (now.charges[kind] < old.charges[kind] ? 0 : old.charges[kind]);
      if (more > 0) note(kind, kind === 'theft' ? { ...here, car: c?.stolen === p.id ? c.type : undefined } : here, more);
    }
    if (c && c.driver === p.id && now.car === old.car && since('impact') && c.impact.speed > 7 && now.tick - bumped > 2 * second) {
      bumped = now.tick;
      note('crash', here);
    }
    if (since('escaped')) note('escape', here);
    if (since('fined')) note('fine', here);
    if (since('exit')) note('arrest', here);
    if (since('acquitted')) note('acquittal');
    if (since('heist')) note('armored', here);
    if (since('fell')) note('plane', here);
    else if (now.hospital && !old.hospital && !(now.tick - p.airCrash < 2 * second)) note('hospital', here);
    if (since('alarm')) note('bank');
    if (now.homes > old.homes) note('home');
    if (since('cup') || (since('result') && old.racing && !now.racing && p.missionResult.reward > 0)) note('race');
    const jam = traffic(w, p, shared);
    if (jam) note('jam', whereIs(jam.x, jam.z));
  };
}

// A queue that no traffic light explains: the longest wait at one is 20 s. In a room
// only the nearby cars are up to date.
const patience = 35 * second, queue = 5, around = 70, again = 5 * 60 * second;
export function jams() {
  const still = new Map();
  let looked = -Infinity, known = [];
  return (w, p, shared = false) => {
    if (w.tick - looked < second) return;
    // After a long gap nobody knows what the cars did in between.
    if (w.tick - looked > 5 * second) still.clear();
    looked = w.tick;
    const stuck = [], here = new Set();
    for (const c of w.cars) {
      if (!c.ai || c.police || c.wreck || c.driver || (shared && hypot(c.x - p.x, c.z - p.z) > 120)) continue;
      here.add(c.id);
      const s = still.get(c.id);
      if (!s || hypot(c.x - s.x, c.z - s.z) > 12) still.set(c.id, { x: c.x, z: c.z, since: w.tick });
      else if (w.tick - s.since > patience) stuck.push(c);
    }
    for (const id of still.keys()) if (!here.has(id)) still.delete(id);
    known = known.filter((j) => w.tick - j.at < again);
    for (const c of stuck) {
      if (stuck.filter((o) => hypot(o.x - c.x, o.z - c.z) < around).length < queue) continue;
      // The same one stays one piece of news for as long as it lasts.
      const same = known.find((j) => hypot(j.x - c.x, j.z - c.z) < 250);
      if (same) same.at = w.tick;
      else {
        known.push({ x: c.x, z: c.z, at: w.tick });
        return c;
      }
    }
  };
}
