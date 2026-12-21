// Only public game files belong here. Never cache room lists, identity or SDK requests.
const cacheName = 'vc-hydratation-city-static-v1';
const three = 'https://cdn.jsdelivr.net/npm/three@0.164.1/';
const modules = `city-menu coast-view emergency events expansion-strings harbor properties radio rescue shore shore-models addresses airfields air-model light-plane transport-detail alignments app architecture audio aviation bentayga bentayga-cabin body-panels boulevard bus-model cab cayenne cayenne-cabin classics classic-body classic-trim classic-cabin coachwork cockpit contacts core damage districts
  drivetrain drone expressway ferrari finish ground handling hilux homes house-plan huracan identity interior kit landscape
  lighting map-terrain medians menus missions model-y models motion motorcycle mustang navigation pickup pilot-route pilot police quality reflections
  road-cars roadbed roadside room-motion skating ski-view speedway speedway-view sports-cars sports-details streets strings tesla tesla-cabin transit truck-model trucks vehicle-parts venues vezel vezel-cabin view visit-view watercraft weapon-view weapons weather world yuki`;
const files = [
  'index.html',
  'styles.css',
  ...modules.split(/\s+/).map((name) => name + '.js'),
  '../../assets/icons/svg/game-hydratation-city.svg',
  '../../assets/icons/ico/game-hydratation-city.ico',
  ...['asphalt/color', 'asphalt/normal', 'grass/color', 'dirt/color', 'woodFloor/color'].map(
    (path) => '../../assets/house-planner/textures/' + path + '.jpg',
  ),
  three + 'build/three.module.js',
  three + 'examples/jsm/utils/BufferGeometryUtils.js',
  three + 'examples/jsm/geometries/RoundedBoxGeometry.js',
];
const absolute = (path) => new URL(path, self.location.href).href;
const assets = new Set(files.map(absolute));

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll([...assets])));
});
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function load(event, key) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(key);
  // The CDN URLs are pinned. Local files should reflect edits on the next reload.
  if (cached && (key.startsWith(three) || !self.navigator.onLine)) return cached;
  let response;
  try {
    response = await fetch(event.request, cached ? { signal: AbortSignal.timeout(3000) } : {});
  } catch (error) {
    if (cached) return cached;
    throw error;
  }
  if (!response.ok) return cached || response;
  event.waitUntil(cache.put(key, response.clone()).catch(() => {}));
  return response;
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (event.request.mode === 'navigate') url.search = '';
  const key = url.href === absolute('./') ? absolute('index.html') : url.href;
  if (assets.has(key)) event.respondWith(load(event, key));
});
