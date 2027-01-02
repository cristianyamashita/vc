// Only public game files belong here. Never cache room lists, identity or SDK requests.
const cacheName = 'vc-hydratation-city-static-v1';
const three = 'https://cdn.jsdelivr.net/npm/three@0.164.1/';
const modules = `fuel fuel-stations fuel-strings fuel-ui fuel-view bar-quarter bar-quarter-view skatepark lake lake-view skirt sitting traffic-stop sky-tower sky-tower-view hifi leisure-strings piano piano-songs piano-sound pool pool-physics pool-rules pool-view bank-view armored lawyer-panel lawyer-view invest invest-strings tablet news news-panel news-stories news-updates paint-styles sign-editor signature car-info place-info directions workshop sound-bank city-sounds cues expressions face voices voice-lines ring-traffic pier pier-view seafront seafront-view resort-rooms resort-view alarm bill-panel billing burnt way-out precinct inquiry manhunt roofs roofs-view clubs club-ui club-view spurs training loading device drive-by drivers officers car-lots car-lots-view car-market car-services garage-plan garage-pits building-parking building-parking-view garden-parking home-parking city-menu coast-view emergency events expansion-strings harbor properties estate tenants estate-photo estate-signs closing-signs estate-ui estate-view radio rescue shore shore-models addresses airfields air-model light-plane transport-detail alignments app architecture audio aviation bentayga bentayga-cabin body-panels boulevard bus-model cab beetle beetle-cabin cayenne cayenne-cabin classics classic-body classic-trim classic-cabin coachwork combat cockpit contacts core crash-view damage dispatch drill districts
  accessories arsenal barber blows brawl bullet-marks car-tops character clothing drivetrain duo noa-orders valet drone elevator-panel elevator-view elevators engine-loops engine-sound expressway facades ferrari fight-panel finish footing gauge gestures glb glide grapple grime grips gun-debris ground guests habits hair handling hilux home-rooms home-view homes hotel hotel-ui house-plan huracan identity interior jeep jeep-cabin kit landscape lanes leaf-view
  lighting manor-plan manor-view map-terrain maverick maverick-cabin medians medic menus missions model-y models motion motorcycle mustang navigation pajero pajero-cabin one-window partner passing people photo places plazas pickup pilot-route pilot police quality quilt reflections relief replay replay-camera replay-store sand saved-copy lane-assist residents ricochet right-of-way
  road-cars roadbed roadside room-motion shop-props shop-rooms shop-windows shopfronts shops skating ski-view skins speedway speedway-view sports-cars sports-details street-names street-plates street-wear streets strings tape cybertruck-cabin tesla tesla-cabin thrown towers tower-view trailer-view trailers prison prison-life prison-view shuttle transit truck-model trucks tumble tutor tutor-panel tutor-strings tutor-tasks welcome window-seat underglow upkeep upkeep-view car-windows vehicle-parts venues vezel vezel-cabin view villa-plan villa-view visit-view waiting wade-view watercraft weapon-view weapons weather work-rooms work-view world yard-pools yuki`;
const files = [
  'index.html',
  'styles.css',
  ...modules.split(/\s+/).map((name) => name + '.js'),
  '../../assets/icons/svg/game-hydratation-city.svg',
  '../../assets/icons/ico/game-hydratation-city.ico',
  ...`asphalt/color asphalt/normal bricksRed/color bricksRed/normal concrete/color concrete/normal
  dirt/color grass/color plaster/color plaster/normal roofTiles/normal woodFloor/color`
    .split(/\s+/)
    .map((path) => '../../assets/house-planner/textures/' + path + '.jpg'),
  three + 'build/three.module.js',
  three + 'examples/jsm/utils/BufferGeometryUtils.js',
  three + 'examples/jsm/geometries/RoundedBoxGeometry.js',
];
const absolute = (path) => new URL(path, self.location.href).href;
// The game also runs without the models and engine sounds, so a host that lacks one must
// not prevent the rest from being saved.
const packs = [
  ...['people', 'weapons'].map((name) => `models/${name}.glb`),
  ...'beetle compact diesel ferrari lambo moto six sport truck turbo v8'.split(' ').map((name) => `audio/${name}.mp3`),
].map(absolute);
const assets = new Set([...files.map(absolute), ...packs]);
// Voices, effects and music are many, so each one is kept after its first use.
const heard = (key) => key.startsWith(absolute('audio/')) && /\.(pack|ogg)$/.test(key);
// An answer that is not read keeps its connection, and six of them block the
// host. Discard the body when the host does not have the pack.
async function save(cache, pack, headers) {
  const response = await fetch(pack, { headers });
  await (response.ok ? cache.put(pack, response) : response.body?.cancel());
}

self.addEventListener('install', (event) => {
  // The saved files keep their names, so a fix here can replace an open worker.
  self.skipWaiting();
  event.waitUntil(
    caches.open(cacheName).then((cache) =>
      Promise.all([cache.addAll(files.map(absolute)), ...packs.map((pack) => save(cache, pack).catch(() => {}))]),
    ),
  );
});
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function load(event, key) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(key);
  // The CDN URLs are pinned. Local files should reflect edits on the next reload.
  if (cached && (key.startsWith(three) || !self.navigator.onLine)) return cached;
  // A pack is too large for the short timeout below. Use the saved
  // copy at once. Download it again for the next visit only if it changed.
  if (cached && (packs.includes(key) || heard(key))) {
    const headers = {};
    for (const [saved, ask] of [['etag', 'If-None-Match'], ['last-modified', 'If-Modified-Since']])
      if (cached.headers.has(saved)) headers[ask] = cached.headers.get(saved);
    event.waitUntil(save(cache, key, headers).catch(() => {}));
    return cached;
  }
  let response;
  if (cached) {
    // The time limit covers the body too. Wait for all of it before answering,
    // or a slow download would reach the page cut in half instead of the copy.
    try {
      const { ok, status, statusText, headers, body } = await fetch(event.request, {
        signal: AbortSignal.timeout(3000),
      });
      if (!ok) return cached;
      const whole = await new Response(body).blob();
      response = new Response(whole, { status, statusText, headers });
    } catch {
      return cached;
    }
  } else response = await fetch(event.request);
  if (response.ok) event.waitUntil(cache.put(key, response.clone()).catch(() => {}));
  return response;
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (event.request.mode === 'navigate') url.search = '';
  const key = url.href === absolute('./') ? absolute('index.html') : url.href;
  if (assets.has(key) || heard(key)) event.respondWith(load(event, key));
});
