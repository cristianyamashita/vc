// What a click on the name of the place shows indoors: which building it is, its address,
// the neighbourhood, and the street or the crossing where it stands. Like car-info.js,
// it changes nothing.
import { addresses, brands, local, visit } from './addresses.js';
import { districtAt } from './districts.js';
import { floorName } from './elevator-panel.js';
import { deedOf, holder, holds, homeAt, offerAt, property, tenanted } from './estate.js';
import { unitAt } from './home-rooms.js';
import { suiteOf } from './hotel.js';
import { doorstepOf, isIndoors } from './house-plan.js';
import { mansions } from './lake.js';
import { whereabouts } from './street-names.js';
import { houseAt } from './world.js';

// The building around the player: a room of an address, or a house that is on the map.
export function placeOf(p) {
  const room = visit(p.floor);
  if (room) return { room, a: room.a, b: room.a.b };
  const b = isIndoors(p) && houseAt(p.x, p.z, 0, 2);
  return b ? { b, a: b.manor ? addresses.find((a) => a.b === b) : undefined } : undefined;
}
export const houseKey = (b, p) =>
  b.manor ? (homeAt(p) ? 'mansion' : 'villaHouse') : b.villa ? 'beachHouse' : b.lot === p.lot ? 'home' : 'residence';
export const placeName = ({ room, a, b }, p, t) => room
  ? brands[a.brand] ?? [b.resort && t(b.resort.name), floorName(a, room.level, t)].filter(Boolean).join(' · ')
  : t(b.mansion?.name ?? houseKey(b, p));

// The number is the one that the search of the map and the real estate office show.
const numberOf = ({ a, b }) => (b.mansion ? mansions.indexOf(b.mansion) + 1 : a ? a.id + 1 : b.villa ? b.lot - 199 : b.lot + 1);
export function addressOf(place) {
  const { a, b } = place;
  const door = a ?? doorstepOf(b), front = a ? { x: a.nx, z: a.nz } : { x: 0, z: b.villa ? -1 : 1 };
  return { number: numberOf(place), district: districtAt(door.x, door.z)?.name, beach: door.z > 4300 && door.z < 5000, ...whereabouts(door, front, b) };
}

// Whose home it is, as a key of the strings. Nothing for shops and offices.
function ownership(w, p, { room, a, b }) {
  const own = homeAt(p);
  if (own === 'home') return { key: 'estateOwned', own: true };
  if (own) {
    const deed = deedOf(p, own);
    return { key: deed ? 'estateOwned' : 'estateLeased', own: true, tenant: tenanted(deed) && deed.let.who };
  }
  if (!a && !b.villa) return { key: Object.values(w.players).some((q) => q !== p && q.lot === b.lot) ? 'placeOther' : 'placeNotYours' };
  if (room?.home === 'flats') {
    const at = local(a, p.x, p.z);
    if (!unitAt(room.units, at.x, at.z)?.own) return;
  }
  const id = [a ? 'a' + a.id : 'b' + b.lot, a && `a${a.id}.${room?.level}`].find((o) => o && property(o));
  if (!id) return;
  const offer = offerAt(w, p);
  return { key: holder(w, id) !== undefined && !holds(p, id) ? 'placeOther' : 'placeNotYours', price: offer?.id === id ? offer.price : undefined };
}

export function createPlaceInfo({ dialog, element, button, close, t, letTo }) {
  const streetName = (code) => (code === 'seafront' || code === 'lakeDrive' ? t(code) : code === 'C' ? t('placeRing') : t('placeStreetName').replace('#', code));
  return (w, p) => {
    const place = placeOf(p);
    if (!place) return;
    dialog('placeInfo');
    const { room, a } = place, at = addressOf(place);
    const sheet = element('div'), about = element('dl', '', sheet);
    sheet.id = 'place-info';
    sheet.className = 'info-sheet';
    const fact = (label, value, name, note) => {
      element('dt', t(label), about);
      const answer = element('dd', value, about);
      answer.className = name;
      if (note) element('small', note, answer);
    };
    fact('placeKind', placeName(place, p, t), 'name');
    const here = room && local(a, p.x, p.z), suite = suiteOf(p), flat = room && unitAt(room.units, here.x, here.z)?.number;
    const inside = suite ? t('stayRoom') + ' ' + suite.suite.number : flat && t('aptNumber').replace('#', flat);
    fact('estateAddress', [[at.street && streetName(at.street), '#' + at.number].filter(Boolean).join(', '), inside].filter(Boolean).join(' · '), 'address');
    fact('placeDistrict', at.district ?? t(at.beach ? 'beach' : 'placeOutskirts'), 'district');
    const pair = (key, [from, to]) => t(key).replace('{a}', from).replace('{b}', to);
    if (at.corner) fact('placeCorner', at.street + ' × ' + at.corner, 'corner');
    else if (at.street) fact('placeStreet', streetName(at.street), 'street',
      [at.between && pair('placeBetween', at.between), at.block && pair('placeBlock', at.block)].filter(Boolean).join(' · '));
    if (room && a.levels > 1) fact('estateHeight', room.level + 1 + ' / ' + a.levels, 'floor');
    const whose = ownership(w, p, place);
    if (whose) fact('placeOwned', t(whose.own ? 'carYes' : 'carNo'), 'whose' + (whose.own ? ' own' : ''), [
      t(whose.key), whose.tenant !== undefined && whose.tenant !== false && letTo(whose.tenant, t),
      whose.price && t('estateForSale') + ' · $' + whose.price.toLocaleString(document.documentElement.lang),
    ].filter(Boolean).join(' · '));
    const ok = button('OK', close, undefined, 'Enter');
    ok.className = 'main';
    ok.focus({ focusVisible: false, preventScroll: true });
  };
}
