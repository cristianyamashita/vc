// Keep the portico, planting beds and railing solid even before the
// decorative model arrives. The same coordinate frame builds the facade.
Tokyo.brastelBeds = [
  [-6.57, 0.886],
  [4.24, 6.91],
];
Tokyo.yokoami = (side) => {
  const { PI } = Tokyo;
  const a = PI - 0.457,
    front = side(-669.5, 226, a).face(-11, 0);
  const entry = front.face(11, -6.6, PI / 2);
  const returnWall = entry.face(3.84, -0.819, -1.104);
  return { a, front, entry, returnWall };
};
Tokyo.brastelGround = (side) => {
  const { entry: e, returnWall } = Tokyo.yokoami(side);
  // The map outlines the roof. At walking height allow the player under
  // the portico, up to the closed doors and the angled poster wall.
  Tokyo.houses.find((h) => h.model === 'brastel').groundRing = [
    e.at(-6.6, -22),
    e.at(-6.6, 0),
    e.at(0.89, 0),
    e.at(0.89, -1.71),
    returnWall.at(-1, 0.06),
    returnWall.at(1, 0.06),
    e.at(6.6, 0),
    e.at(6.6, -22),
  ];
  for (const [l, r] of Tokyo.brastelBeds) e.footprint((l + r) / 2, 0.529, r - l, 1.18, 0.95);
  e.footprint(0.12, 1.644, 13.59, 3.29, 0.14);
  e.footprint(-0.29, 3.055, 9.52, 0.062, 1.034);
  e.footprint(16.885, 2.312, 19.94, 1.954, 0.14);
};

// A zone is a visual layer. Road connectivity, shop locations, building
// outlines and the walkable deck of the museum are always available.
Tokyo.regions = (makeKit, scene, architecture) => {
  const zones = [
    {
      model: 'brastel',
      x: -663,
      z: 237,
      range: 470,
      width: 2048,
      height: 512,
      script: './brastel.js',
      local: './assets/local-yokoami.js',
      texture: './assets/brastel-sim.webp',
    },
    { model: 'castalia', x: 230, z: 35, range: 470, width: 1024, height: 256, script: './addresses.js' },
    {
      model: 'basudev',
      x: -382,
      z: 898,
      range: 470,
      width: 1024,
      height: 512,
      script: './basudev.js',
      local: './assets/local-midori.js',
      texture: './assets/basudev.webp',
    },
    // The park (radius 434 m) is entirely inside the shopping centre's range.
    { model: 'olinas', x: 1230, z: 300, range: 700, width: 2048, height: 1024, script: './olinas.js' },
  ];
  // Classic scripts work directly from file: as well as through the offline shell.
  function load(url) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timer = setTimeout(() => finish(false), 8000);
      function finish(ok) {
        clearTimeout(timer);
        script.onload = script.onerror = null;
        script.remove();
        if (ok) resolve();
        else reject(new Error('Tokyo Stroll: ' + url));
      }
      script.src = url;
      script.onload = () => finish(true);
      script.onerror = () => finish(false);
      document.head.append(script);
    });
  }
  let dirty = false;
  function request(zone) {
    if (zone.ready || zone.retry) return;
    if (zone.pending) return zone.pending;
    const files = [];
    if (!Tokyo[zone.model]) files.push(load(zone.script));
    if (zone.local && Tokyo.fileTextures && !Tokyo.fileTextures[zone.texture]) files.push(load(zone.local));
    zone.pending = Promise.all(files)
      .then(() => {
        if (!Tokyo[zone.model]) throw new Error(zone.script);
        zone.ready = true;
      })
      .catch((error) => {
        console.warn(error);
        // Reconsider the zone even if the player stopped walking.
        zone.retry = setTimeout(() => {
          zone.retry = null;
          dirty = true;
        }, 10000);
      })
      .finally(() => {
        zone.pending = null;
        dirty = true;
      });
    return zone.pending;
  }
  // A jump waits for nearby scripts, but never for an unrelated prefetch.
  // Completions only invalidate the view. They never navigate the player.
  function prepare(p) {
    const waiting = [];
    for (const zone of zones) {
      const gap = Tokyo.distance(zone, p) - zone.range;
      if (gap > 115) continue;
      const pending = request(zone);
      if (pending && gap < 0) waiting.push(pending);
    }
    // On a slow connection let the player move among the survey models
    // while the detailed layer finishes loading in the background.
    if (waiting.length)
      return Promise.race([Promise.all(waiting), new Promise((resolve) => setTimeout(resolve, 750))]);
  }
  function update(p) {
    dirty = false;
    for (const zone of zones) {
      const gap = Tokyo.distance(zone, p) - zone.range;
      if (gap < 115) request(zone);
      if (gap > 155 && zone.kit) {
        zone.kit.dispose();
        zone.kit = null;
      }
      if (zone.fallback && (zone.ready || gap > 0)) {
        scene.remove(zone.fallback);
        zone.fallback.geometry.dispose();
        zone.fallback = null;
      }
      if (!zone.ready && gap < 0 && !zone.fallback) {
        // Retain surveyed buildings even if a regional download fails.
        const houses = Tokyo.houses.filter((h) => h.model && h.model.startsWith(zone.model));
        zone.fallback = architecture.meshes(houses);
        scene.add(zone.fallback);
      }
      if (zone.ready && !zone.kit && gap < 40) {
        // Street trees and shrubs live in the 84 m cells, not in the kit.
        // Keep their lightweight placement records once across visits.
        const kit = makeKit(zone, zone.registered ? () => {} : undefined);
        Tokyo[zone.model](kit);
        if (zone.model === 'olinas') Tokyo.kinshi(kit, kit.light);
        zone.registered = true;
        zone.kit = kit;
      }
      zone.kit?.show(p);
    }
  }
  return {
    prepare,
    update,
    get dirty() {
      return dirty;
    },
  };
};
