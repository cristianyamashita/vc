Tokyo.life = (scene, lighting, sound, savePosition) => {
  const bridge = Tokyo.bridge;
  const { ground } = Tokyo.terrain;
  const sameLevel = (p, q) =>
    p.express || q.express
      ? p.express?.id === q.express?.id
      : !bridge.near(p) || Math.abs(ground(p) - ground(q)) < 2;
  const { T, PI, along, offset, bearing, random, clamp, distance, blocked, floor, delta, cos, sin } = Tokyo;
  const rand = random(931);
  // Use Mercer St's articulated pedestrians, body panels and wheels. Convert
  // their baked paint channels to linear colours for the Serra lighting pass.
  Object.assign(Mercer, Mercer.createWorld(true));
  scene.add(Mercer.street);
  for (const key of ['shade', 'halo'])
    Mercer.canvasMap(key, 96, 96, (ctx) => {
      const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
      g.addColorStop(0, key === 'shade' ? '#000000bd' : 'white');
      g.addColorStop(0.48, key === 'shade' ? '#000000a5' : '#ffffff21');
      g.addColorStop(1, key === 'shade' ? '#00000000' : '#ffffff00');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 96, 96);
    });
  const paint = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 84,
    specular: 0x45464c,
    side: T.DoubleSide,
  });
  const cloth = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const tinted = new T.MeshPhongMaterial({
    color: 0x0e1825,
    transparent: true,
    depthWrite: false,
    shininess: 126,
  });
  Tokyo.coachwork(lighting, paint, tinted, cloth);
  const shade = new T.MeshBasicMaterial({ map: Mercer.maps.shade.color, transparent: true, depthWrite: false });
  const keys = ['shade', 'tint'];
  const mats = new Map(keys.map((key, i) => [Mercer.material(key), [shade, tinted][i]]));
  // Mercer batches use 8-bit sRGB paint. Convert the 256 possible channel values
  // once instead of running the transfer curve on every vertex of the fleet.
  const linear = Float32Array.from({ length: 256 }, (_, i) => new T.Color(i * 0x010101).r);
  function convert(group, material) {
    for (const [k, { color }] of Object.entries(Mercer.maps)) {
      if (!k.startsWith('plate') && k !== 'cab') continue;
      const source = Mercer.material(k);
      if (!mats.has(source)) {
        color.colorSpace = T.SRGBColorSpace;
        mats.set(
          source,
          k === 'cab'
            ? new T.MeshLambertMaterial({ map: color, transparent: true, depthWrite: false })
            : new T.MeshBasicMaterial({ map: color }),
        );
      }
    }
    group.traverse((o) => {
      o.layers.set(0);
      if (!o.isMesh) return;
      const mat = mats.get(o.material);
      const g = o.geometry;
      // The shared pedestrian has a fixed side shadow for Mercer St.
      // In this scene the actual key light supplies the cast shadow.
      if (mat === shade && material === cloth) g.setDrawRange(0, 6);
      if (!g.attributes.finish && g.attributes.paint) {
        const kinds = g.attributes.paint;
        const finish = new Float32Array(kinds.count);
        for (let i = 0; i < finish.length; i++) finish[i] = kinds.getW(i);
        g.setAttribute('finish', new T.BufferAttribute(finish, 1));
      }
      if (mat) {
        o.material = mat;
        return;
      }
      if (!g.attributes.color) {
        const a = g.attributes.paint;
        const rgb = new Float32Array(a.count * 3);
        for (let j = 0; j < a.count; j++) {
          rgb[j * 3] = linear[Math.round(a.getX(j) * 255)];
          rgb[j * 3 + 1] = linear[Math.round(a.getY(j) * 255)];
          rgb[j * 3 + 2] = linear[Math.round(a.getZ(j) * 255)];
        }
        g.setAttribute('color', new T.BufferAttribute(rgb, 3));
        g.deleteAttribute('paint');
      }
      o.material = material;
      o.castShadow = o.receiveShadow = true;
    });
  }
  const person = Mercer.pedestrians([], true),
    vehicle = Mercer.traffic(0, true, {
      wheel: Tokyo.roadWheel(false),
      front: Tokyo.roadFront,
      fastback: Tokyo.fastback,
      fleet: Tokyo.roadFleet,
    }),
    taxi = Tokyo.taxis();
  function makePerson(id, outfit, seated = false) {
    const actor = person(id, outfit, seated);
    convert(actor.root, cloth);
    return actor;
  }
  const hero = makePerson(13);
  const hiddenBody = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide });
  const body = [];
  hero.root.traverse((o) => {
    if (o.material === cloth) body.push(o);
  });
  // First person hides the body from the main camera but keeps its
  // articulated silhouette in both the sun and lamp shadow passes.
  function bodyVisible(show) {
    const material = show ? cloth : hiddenBody;
    if (body[0].material !== material) for (const mesh of body) mesh.material = material;
  }
  const driving = Tokyo.driving(lighting.uniforms);
  // The order also identifies the saved vehicle when resuming a drive.
  const fleet = [
    ['sport', 0xc93723],
    ['suv', 0xf3f1df],
    ['sedan', 0x305986],
    ['suv', 0xbac2c5],
    ['taxi'],
    ['sedan', 0xf6f5ef],
    ['taxi'],
    ['sedan', 0x538e89],
    ['sedan', 0x293039],
    ['taxi'],
    ['tesla', 0xf5f6f8],
    ['suv', 0x35404d],
    ['cybertruck', 0xb9bdc0],
  ];
  // Local +X follows the beam. The lens spacing, height and outward aim
  // are the same whether this car belongs to the player or to traffic.
  function headlamps(halos) {
    const lamps = halos.filter(o => o.position.x > 0);
    const forward = new T.Vector3(1, 0, 0);
    for (const lens of lamps) {
      const p = lens.position;
      lens.aim = new T.Vector3(15.8, -0.35, p.z * 2.6);
      const rotation = new T.Quaternion().setFromUnitVectors(forward, lens.aim.clone().sub(p).normalize());
      lens.beam = new T.Matrix4().makeRotationFromQuaternion(rotation).setPosition(p);
    }
    return lamps;
  }
  function makeCar(i, patrol = false) {
    const [type, color] = fleet[i];
    const plate = 12 + i * 4 + '-' + (76 - i * 2);
    const car = type === 'taxi' ? taxi(plate) : vehicle(patrol ? 0xfafafa : color, 'す ' + plate, type);
    car.type = type;
    convert(car.g, paint);
    car.g.name = 'car';
    car.halos = car.g.children.filter((o) => o.isSprite);
    car.headlamps = headlamps(car.halos);
    driving.install(car);
    return car;
  }
  function placeCar(car, p, angle, moving = false) {
    car.express = p.express || null;
    car.x = p.x;
    car.z = p.z;
    car.angle = angle;
    if (!moving) driving.animate(car);
    car.upper = p.upper ?? bridge.elevated(p, angle);
    driving.settleWheels(car);
  }
  const cars = fleet.map((_, i) => makeCar(i));
  // Only instantiate nearby parking bays. A parked car joins the
  // normal vehicle pool when driven off its forecourt.
  const lotCars = [makeCar(5), makeCar(8), makeCar(11), makeCar(2)];
  // Append scooters after all existing ids used by shared links and saves.
  const makeBike = Tokyo.scooters();
  const scooters = Tokyo.scooterStands.map(() => makeBike());
  // Expressway traffic reuses the fleet buffers. Keep pristine templates even
  // when the player takes the original car, swaps its driver or dents it.
  const templates = new Map();
  for (const id of [2, 3, 5, 7, 8, 9]) {
    const c = cars[id];
    c.sharedPanels = true;
    const model = c.g.clone(),
      wheelIndices = c.wheels.map((w) => c.g.children.indexOf(w));
    templates.set(id, () => {
      const g = model.clone(),
        body = g.getObjectByName(c.body.name);
      const halos = body.children.filter((o) => o.isSprite);
      for (const light of halos) light.material = light.material.clone();
      const car = {
        g,
        body,
        halos,
        headlamps: headlamps(halos),
        type: c.type,
        nose: c.nose,
        sharedPanels: true,
        wheelbase: c.wheelbase,
        radius: c.radius,
        track: c.track,
        heights: new Float32Array(4),
        wheels: wheelIndices.map((i) => g.children[i]),
        driver: body.getObjectByName('driver'),
        stops: body.getObjectByName('brake lights'),
        reverse: body.getObjectByName('reverse lights'),
        indicators: ['left indicator', 'right indicator'].map((name) => body.getObjectByName(name)),
        pavement: 0,
        slip: 0,
        steer: 0,
        shift: 0,
        throttle: 0,
      };
      Tokyo.damage.reset(car);
      Mercer.street.add(g);
      return car;
    });
  }
  // Append traffic after saved vehicle IDs. Reserve extra vehicles for
  // opposing lanes and for crossing traffic visible from the approach.
  const streams = [2, 5, 7, 8, 3, 9].map((id, i) => {
    const c = makeCar(id);
    c.flow = i < 3 ? 'opposing' : 'cross';
    return c;
  });
  // Preserve saved vehicle IDs by appending the west-exit taxis after the bikes.
  const bicycles = Tokyo.bicycles(makePerson);
  const rankCabs = [makeCar(4), makeCar(6)];
  const parkedCars = lotCars.concat(rankCabs);
  // Extra station bikes follow the original taxi IDs in shared links.
  const originalFleetSize = 12;
  const curbside = cars.slice(0, originalFleetSize).concat(lotCars, scooters, streams, bicycles);
  curbside.splice(curbside.length - Tokyo.stationStreet.racks.length, 0, ...rankCabs);
  // New models must follow all the existing saved car, taxi and bike IDs.
  curbside.push(...cars.slice(originalFleetSize));
  cars.push(...streams);
  const lot = { x: 884.7, z: 247.2 };
  const bays = [-4.02, 1.34].map((u) => ({ ...offset(lot, -PI / 2 - 0.071, 0, u), angle: -PI / 2 - 0.071 }));
  function parkNearby() {
    for (const bike of bicycles) {
      if (bike !== player.car) bike.g.visible = distance(player, bike) < 110;
    }
    for (const bike of scooters) {
      if (bike !== player.car) bike.g.visible = distance(player, bike) < 135;
    }
    const nearby = (p) => distance(player, p) < 104 && distance(player, p) > 3.6;
    const free = (p) => !curbside.some((c) => active(c) && distance(c, p) < 4.95);
    const spots = [...bays, ...Tokyo.lots].filter(nearby);
    const rank = Tokyo.ryogoku.taxis.filter(nearby);
    for (const car of parkedCars) {
      if (car !== player.car && distance(player, car) > 128) car.g.visible = false;
    }
    for (const car of parkedCars) {
      if (car === player.car || car.g.visible) continue;
      const p = (rankCabs.includes(car) ? rank : spots).find(free);
      if (!p) continue;
      if (car.damage) Tokyo.damage.reset(car);
      car.delivery = null;
      car.g.visible = true;
      car.parked = true;
      occupants.setDriver(car, true);
      placeCar(car, p, p.angle);
    }
  }
  // Coat, trousers, accessories and shoes. Each walker keeps a distinct
  // combination when the crowd moves between neighbourhoods.
  const outfits = [
    [0x198d90, 0x243754, 0xf6c674, 0xf1eade],
    [0xf3aa32, 0x475c77, 0x7d354b, 0x583b32],
    [0xbaacdb, 0x403453, 0x566fb0, 0xe5e0ec],
    [0x344574, 0xb8a78d, 0xe25b46, 0x372f32],
    [0xdf574b, 0x283448, 0xf5dabc, 0xf5eadc],
    [0x98bf93, 0x4e5245, 0x773950, 0x603e2a],
    [0xf2e6ca, 0x497395, 0x28746a, 0xb66849],
    [0xa83e61, 0x392d39, 0xe2b057, 0x2a2027],
    [0x4179c3, 0xd7cdb8, 0xd99565, 0xf1f0e9],
    [0x373d46, 0x65717d, 0x81caca, 0x211e28],
    [0xf0a5ae, 0x72545c, 0x934353, 0xf7efea],
    [0xbd7543, 0x254351, 0x345db3, 0x342725],
    [0x83c4df, 0x3e4869, 0x474061, 0xf1e9dc],
    [0x397351, 0xa99a78, 0xf1dfb5, 0x482e25],
    [0x8952a0, 0x343645, 0xe3cfc7, 0x352339],
    [0xcecbc4, 0x585573, 0x218682, 0x443b40],
    [0xe87f47, 0x38546d, 0x323846, 0xf7f2e4],
  ];
  const people = outfits.map((outfit, i) => makePerson(i + 1, outfit));
  // Share the pair across vehicles. Keep the near pools distinct and
  // let the soft edges overlap farther down the road.
  const headlights = Array.from({ length: 2 }, () => {
    const light = new T.SpotLight(0xffedc4, 0, 37, 0.28, 0.74, 1.4);
    light.name = 'vehicle headlight';
    scene.add(light, light.target);
    return light;
  });
  function updateHeadlights(car) {
    const bike = Tokyo.twoWheels(car);
    const power = car ? lighting.uniforms.night.value * 246 + lighting.uniforms.rain.value * 52 : 0;
    for (let i = 0; i < headlights.length; i++) {
      const light = headlights[i];
      light.intensity = bike ? (i === 0 ? power : 0) : power / 2;
      if (!light.intensity) continue;
      light.angle = bike ? 0.47 : 0.28;
      light.penumbra = bike ? 0.52 : 0.74;
      if (bike) {
        const head = offset(car, car.angle, 0.73);
        const aim = offset(car, car.angle, 15.8);
        light.position.set(head.x, car.g.position.y + 1.07 + car.body.position.y + 0.73 * car.body.rotation.z, head.z);
        light.target.position.set(aim.x, car.g.position.y + car.g.rotation.z * 15.8, aim.z);
      } else {
        const lens = car.headlamps[i];
        lens.getWorldPosition(light.position);
        car.body.localToWorld(light.target.position.copy(lens.aim));
      }
    }
  }
  const player = { x: 0, z: 0, angle: 0, view: 0, pitch: 0, speed: 0, car: null, walk: 0 };
  const drone = Tokyo.drone(scene, player, hero);
  const focus = () => (drone.active && !drone.returning ? drone : player);
  const occupants = Tokyo.occupants({ hero, player, makePerson, canWalk, ground, hitPedestrian, sound });
  const pursuit = Tokyo.pursuit({
    player,
    hero,
    occupants,
    makeCar,
    makePerson,
    driving,
    placeCar,
    freeCar,
    sameLevel,
    curbside,
    touches,
    canWalk,
  });
  const isWorkVehicle = (c) => c.type === 'taxi' || c.type === 'scooter';
  const workPaused = () => pursuit.wanted > 0 && !!player.car && isWorkVehicle(player.car);
  const fares = Tokyo.fares(player, makePerson, sound, savePosition, hitPedestrian, workPaused, outfits);
  const motorists = [];
  const pedestrians = () => [
    ...people, ...occupants.drivers, ...fares.pedestrians, ...pursuit.patrols.map((c) => c.officer),
  ].filter((a) => a?.root.visible);
  const pilot = Tokyo.pilot(player, curbside, people, sameLevel, driving, motorists, pedestrians, pursuit.patrols, safePose);
  const drivers = Tokyo.drivers(driving, curbside, player, sameLevel, rand, pursuit.patrols);
  const footpaths = Tokyo.paths.filter((r) => r.length > 23);
  // Spread visitors across the pedestrian avenue instead of lining
  // them up along the single centreline in the map data.
  const marketWalks = [];
  for (const u of [-2.65, -1.55, -0.65, 0.65, 1.55, 2.65]) {
    const a = Tokyo.asakusa.point(u, -8), b = Tokyo.asakusa.point(u, -295);
    marketWalks.push(Tokyo.path([a.x * 10, a.z * 10, b.x * 10, b.z * 10]));
  }
  let localCars = [],
    localWalks = [],
    center = null;
  function nearby(list, radius) {
    const observer = focus();
    return list
      .flatMap((path) =>
        path.segs.flatMap((seg) => {
          const t = clamp(
            (observer.x - seg.a.x) * sin(seg.angle) - (observer.z - seg.a.z) * cos(seg.angle),
            0,
            seg.len,
          );
          const d = distance(observer, offset(seg.a, seg.angle, t));
          return d < radius ? [{ path, dist: t + seg.start, d }] : [];
        }),
      )
      .sort((a, b) => a.d - b.d);
  }
  const roadSamples = [-1.38, 0, 1.38], curbSamples = [-1.5, -0.5, 0.5, 1.5];
  const truckSamples = [-1.8, -0.6, 0.6, 1.8];
  function freeCar(p, angle, drivingOnCurb = false, car) {
    // Keep traffic on the road. A player may cross a low kerb, but poles,
    // trees, buildings, water and the elevated museum deck still block cars.
    const radius = car?.halfWidth ?? 0.88;
    const samples = car?.type === 'cybertruck' ? truckSamples : drivingOnCurb ? curbSamples : roadSamples;
    return samples.every((s) => {
      const q = offset(p, angle, s);
      if (drivingOnCurb) return floor(q) <= 0.15 && Tokyo.walkable(q, radius);
      return !blocked(q, radius) && !floor(q);
    });
  }
  const active = (c) => c.g.visible || c === player.car;
  // Walk upstream from upcoming intersections so traffic enters from
  // out of view, in a legal lane. Use the other carriageway on split roads.
  const streamRandom = random(3301);
  function approach(flow, initial) {
    const a = player.car ? player.angle : player.view;
    const candidates = [];
    for (const { path } of localCars) {
      const edge = path.edge;
      for (const dir of path.one ? [1] : [1, -1]) {
        const angle = edge.angle + (dir < 0 ? PI : 0);
        const dot = cos(angle - a);
        const end = dir > 0 ? edge.b : edge.a;
        const dx = end.x - player.x,
          dz = end.z - player.z;
        const forward = dx * sin(a) - dz * cos(a),
          side = dx * cos(a) + dz * sin(a);
        let target;
        if (flow === 'opposing') {
          if (dot > -0.9 || Math.abs(side) > 18 || forward > 95) continue;
          target = (initial ? 25 : 55) + streamRandom() * 42 - forward;
        } else {
          if (
            Math.abs(dot) > 0.54 ||
            forward < 0 ||
            forward > 76 ||
            Math.abs(side) > 14 ||
            end.edges.length < 3
          )
            continue;
          target = (initial ? 19 : 43) + streamRandom() * 22;
        }
        let road = edge,
          node = end;
        // Short blocks are common around divided avenues.
        for (let j = 0; j < 6 && target > road.len - 8; j++) {
          const up = road.a === node ? road.b : road.a;
          const next = up.edges.find(
            (e) => e !== road && (!e.one || e.b === up) && cos(angle - e.angle) * (e.b === up ? 1 : -1) > 0.94,
          );
          if (!next) break;
          target -= road.len;
          node = up;
          road = next;
        }
        if (target < 2 || road.len < 18) continue;
        const way = road.b === node ? 1 : -1;
        const d = clamp(target, 8, road.len - 8);
        const lane = drivers.block(road, way, way === 1 ? road.len - d : d);
        if (!lane) continue;
        const p = along(lane.path, lane.s, lane.lateral);
        if (distance(p, player) < (initial ? 13 : 42) || distance(p, player) > 123) continue;
        candidates.push({
          ...lane,
          score: Math.abs(side) * 1.5 + Math.abs(forward - 26) * 0.3 + streamRandom() * 27,
        });
      }
    }
    return candidates.sort((a, b) => a.score - b.score);
  }
  function spawn(actor, vehicle, initial) {
    const randomValue = actor.flow ? streamRandom : rand;
    const object = vehicle ? actor.g : actor.root;
    object.visible = false;
    const list = vehicle ? localCars : localWalks;
    if (!list.length) return;
    const approaches = actor.flow ? approach(actor.flow, initial) : [];
    for (let j = 0; j < 24; j++) {
      const preferred = approaches[j];
      if (actor.flow && !preferred) return;
      const item = list[Math.floor(randomValue() * Math.min(list.length, j < 12 ? 8 : 24))];
      const path = preferred?.path || item.path;
      const dir = preferred?.dir ?? ((path.one && vehicle) || randomValue() < 0.5 ? 1 : -1);
      const range = initial ? 66.5 : 107;
      const min = Math.max(8, item.dist - range);
      const max = Math.min(path.length - 8, item.dist + range);
      const s = vehicle
        ? (preferred?.s ?? min + randomValue() * (max - min))
        : clamp(item.dist + (randomValue() - 0.5) * range * 2, 2, path.length - 2);
      const lateral = vehicle ? drivers.lane(path, dir) : dir * randomValue() * 0.32;
      const p = along(path, s, lateral),
        d = distance(focus(), p);
      if (d < (initial ? 7 : 44) || d > (vehicle ? 122 : 89)) continue;
      if (vehicle) {
        if (
          Tokyo.express.underRamp(p) ||
          !Tokyo.signals.canSpawn(p) ||
          !drivers.canStart({ path, dir, s, lateral }) ||
          !freeCar(p, p.angle, false, actor) ||
          curbside.some((c) => active(c) && distance(p, c) < 10) ||
          pursuit.patrols.some((c) => c.g.visible && distance(p, c) < 10)
        )
          continue;
        if (actor.damage) Tokyo.damage.reset(actor);
        actor.delivery = null;
        actor.parked = false;
        occupants.setDriver(actor, true);
        placeCar(actor, p, p.angle + (dir < 0 ? PI : 0));
      } else {
        if (
          !floor(p) ||
          Tokyo.express.underRamp(p) ||
          !Tokyo.walkable(p, 0.31) ||
          people.some((c) => c.root.visible && distance(c.root.position, p) < 2.75)
        )
          continue;
        actor.recovery = null;
        actor.animate(0, 2, 0, false);
        actor.root.position.set(p.x, ground(p, bridge.elevated(p, p.angle)) + 0.012, p.z);
      }
      object.visible = true;
      Object.assign(actor, {
        path,
        s,
        dir,
        lateral,
        pace: vehicle ? 5.6 + randomValue() * 3.8 : 1.04 + randomValue() * 0.49,
        next: undefined,
        travel: 0,
        parked: false,
      });
      if (vehicle) actor.velocity = actor.pace * driving.grip();
      return;
    }
  }
  function populate(initial) {
    center = { x: focus().x, z: focus().z };
    localCars = nearby(drivers.traffic, 96);
    localWalks = nearby(footpaths, 73);
    const market = nearby(marketWalks, 18);
    if (market.length) localWalks.unshift(...market);
    if (initial) {
      for (const a of people) a.root.visible = false;
      for (const car of curbside) car.g.visible = false;
    }
  }
  function reset(place) {
    pilot.cancel();
    pilot.hacked = false;
    fares.end();
    occupants.reset();
    pursuit.resume(place.wanted);
    for (const c of curbside) {
      c.delivery = c.express = null;
      if (c.damage) Tokyo.damage.reset(c);
    }
    Object.assign(player, {
      upper: false,
      caught: false,
      express: null,
      ...place,
      view: place.view ?? (place.lookAt ? bearing(place, place.lookAt) : place.angle),
      pitch: place.pitch ?? 0,
      speed: 0,
      car: null,
      walk: 0,
    });
    player.angle = place.driving ? place.angle : player.view;
    player.store = place.store;
    populate(true);
    scooters.forEach((bike, i) => {
      const stand = Tokyo.scooterStands[i];
      bike.equip(Tokyo.bikes[0]);
      bike.loaded.visible = false;
      occupants.setDriver(bike, true);
      placeCar(bike, stand, stand.angle);
    });
    for (const bike of bicycles) {
      if (bike.x === undefined) placeCar(bike, bike.home, bike.home.angle);
      else driving.animate(bike);
    }
    if (place.parking) seedBlock(place);
    else if (place.vehicle) {
      // Reuse the same model and number plate. Traffic starts afresh and
      // the player's car stays stopped until the controls are pressed.
      const saved = place.vehicle,
        car = curbside[saved.id];
      car.g.visible = car.parked = true;
      if (car.type === 'scooter' && fares.owns(saved.bike)) {
        car.equip(Tokyo.bikes.find((spec) => spec.id === saved.bike));
      }
      if (saved.dents && car.type !== 'bicycle') Tokyo.damage.reset(car, saved.dents);
      if (place.driving) {
        player.car = car;
        occupants.board(car, true);
      } else occupants.setDriver(car, saved.hasDriver ?? !place.trip);
      placeCar(car, place.driving ? player : saved, saved.angle);
      if (place.driving && car.type === 'bicycle') car.pose(car, true);
      if (player.car && (place.trip || !workPaused())) fares.begin(place.trip);
      else if (car.type !== 'taxi') car.delivery = place.trip;
    }
    parkNearby();
    cars.forEach((a) => {
      if (!a.g.visible) spawn(a, true, true);
    });
    people.forEach((a) => {
      if (!a.root.visible) spawn(a, false, true);
    });
  }
  function seedBlock(place) {
    const rank = ['ryogoku', 'skytree', 'olinas', 'taxi'].includes(place.key);
    const car =
      place.key === 'tesla' || place.key === 'cybertruck'
        ? cars.find((c) => c.type === place.key)
        : rank
          ? cars.find((c) => c.type === 'taxi')
          : cars[0];
    car.g.visible = true;
    car.parked = true;
    occupants.setDriver(car, true);
    // A landmark's camera can face upstream. Park facing with traffic.
    const { edge } = Tokyo.network.snap(place.parking);
    const reverse = edge.one && cos(edge.angle - place.angle) < -0.7;
    placeCar(car, place.parking, place.angle + (reverse ? PI : 0));
    // Seed the immediate block before filling side streets.
    for (let i = 0; i < 5; i++) {
      const p = offset(place, place.angle, 9 + i * 7.8, i % 2 ? 0.22 : 0);
      if (!floor(p) || blocked(p, 0.32)) continue;
      const a = people[i];
      a.recovery = null;
      a.animate(0, 2, 0, false);
      a.root.visible = true;
      const dir = i % 2 ? 1 : -1;
      const path = { length: 55, segs: [{ a: place, angle: place.angle, start: 0 }] };
      Object.assign(a, { path, s: 9 + i * 7.8, dir, lateral: 0, travel: 0, pace: 1.12 + i * 0.063 });
    }
    const p = offset(place.parking, place.angle, 23, 1.98);
    const { edge: street, f } = Tokyo.network.snap(p);
    const dir = street.one || cos(street.angle - place.angle) > 0 ? 1 : -1;
    const lane = drivers.block(street, dir, f * street.len);
    if (!drivers.canStart(lane)) return;
    const start = along(lane.path, lane.s, lane.lateral);
    if (!Tokyo.signals.canSpawn(start) || !freeCar(start, start.angle) || distance(start, player) < 8) return;
    const passing = cars[1];
    passing.g.visible = true;
    occupants.setDriver(passing, true);
    Object.assign(passing, lane, { pace: 6.7, parked: false, velocity: 6.7 * driving.grip() });
    placeCar(passing, start, start.angle + (dir < 0 ? PI : 0));
  }
  function closest() {
    return curbside
      .filter((c) => active(c) && sameLevel(player, c))
      .sort((a, b) => distance(player, a) - distance(player, b))[0];
  }
  function touches(p, c, margin = 0.25) {
    if (!sameLevel(p, c)) return false;
    const x = p.x - c.x,
      z = p.z - c.z;
    return (
      Math.abs(x * cos(c.angle) + z * sin(c.angle)) < (Tokyo.twoWheels(c) ? 0.34 : c.halfWidth ?? 0.93) + margin &&
      Math.abs(x * sin(c.angle) - z * cos(c.angle)) <
        (Tokyo.twoWheels(c) ? c.wheelbase / 2 + c.radius + 0.12 : c.halfLength ?? 2.26) + margin
    );
  }
  function interaction() {
    if (pursuit.arrest) return '';
    if (player.express) return '';
    if (player.car?.type === 'bicycle') return 'parkBicycle';
    if (player.car?.type === 'scooter') return 'dismount';
    if (player.car) return fares.canDeliver ? 'deliver' : 'exit';
    const c = closest();
    if (!c || distance(player, c) >= 5.6) return '';
    if (c.type === 'bicycle') return 'rideBicycle';
    if (c.type === 'scooter') return 'rideScooter';
    return c.type === 'taxi' && !pursuit.wanted ? 'driveTaxi' : 'enter';
  }
  function canWalk(from, p) {
    return (
      bridge.allowed(from, p) &&
      Tokyo.walkable(p) &&
      !curbside.some((c) => active(c) && touches(p, c)) &&
      !pursuit.patrols.some((c) => c.g.visible && touches(p, c))
    );
  }
  function handOver() {
    const car = player.car;
    const { x, z, angle } = fares.target;
    if (!fares.payDelivery()) return false;
    pilot.cancel();
    pilot.hacked = false;
    occupants.leave();
    // Return the model to the traffic pool. It must no longer be available
    // for entry or block the pedestrian at the handoff.
    car.g.visible = car.parked = false;
    car.delivery = null;
    // The kerb may have acquired a post or tree as this block streamed in.
    const kerb = [0, 0.9, -0.9, 1.8, -1.8, 2.7, -2.7]
      .map((d) => offset({ x, z }, angle, d))
      .find((q) => floor(q) === 0.125 && canWalk(car, q));
    Object.assign(player, kerb, {
      car: null,
      speed: 0,
      upper: false,
      view: car.angle,
      angle: car.angle,
      pitch: 0,
    });
    sound?.payment();
    savePosition?.();
    return true;
  }
  function enterExit() {
    if (pursuit.arrest) return false;
    const car = player.car;
    if (car) {
      if (fares.busy || player.express) return false;
      if (fares.canDeliver) return handOver();
      for (const side of Tokyo.twoWheels(car) ? [-0.91, 0.91, -1.32, 1.32, 0] : [-1.86, 1.86, -1.4, 1.4, 0])
        for (const s of [0, -1, 1, -3.1, 3.1]) {
          const q = offset(car, car.angle, s, side);
          if (!canWalk(car, q)) continue;
          pilot.cancel();
          pilot.hacked = false;
          occupants.leave();
          car.g.visible = true;
          driving.animate(car);
          if (fares.phase === 'deliver' || car.type === 'scooter') car.delivery = fares.snapshot();
          fares.end();
          Object.assign(player, q, {
            speed: 0,
            car: null,
            view: car.angle,
            angle: car.angle,
            pitch: 0,
          });
          return true;
        }
      return false;
    }
    if (!interaction()) return false;
    const c = closest();
    pilot.hacked = false;
    occupants.board(c);
    c.parked = true;
    if (c.type === 'bicycle') c.pose(c, true);
    else driving.animate(c);
    Object.assign(player, {
      car: c,
      upper: c.upper,
      x: c.x,
      z: c.z,
      angle: c.angle,
      view: c.angle,
      speed: 0,
      pitch: 0,
    });
    if (c.delivery || !workPaused()) fares.begin(c.delivery);
    return true;
  }
  // Use the struck face and the centre of its overlap with the axle.
  // This keeps a straight bumper hit symmetric even at highway speeds.
  function vehicleContact(probe, other, radius) {
    const dx = probe.x - other.x,
      dz = probe.z - other.z;
    const forward = dx * sin(other.angle) - dz * cos(other.angle);
    const side = dx * cos(other.angle) + dz * sin(other.angle);
    const bike = Tokyo.twoWheels(other);
    const half = bike ? 0.34 : other.halfWidth ?? 0.93;
    const end = bike ? other.wheelbase / 2 + other.radius + 0.12 : other.halfLength ?? 2.26;
    const middle = (x, limit) => (Math.max(-limit, x - radius) + Math.min(limit, x + radius)) / 2;
    if (Math.abs(forward) - end >= Math.abs(side) - half) {
      return {
        point: offset(other, other.angle, Math.sign(forward) * end, middle(side, half)),
        normal: other.angle + (forward < 0 ? PI : 0),
      };
    }
    return {
      point: offset(other, other.angle, middle(forward, end), Math.sign(side) * half),
      normal: other.angle + (Math.sign(side) * PI) / 2,
    };
  }

  // Sample the same collision field as freeCar, only on contact. The
  // gradient distinguishes a glancing wall strike from a head-on stop.
  function wallContact(q, angle, sign, nose) {
    const radius = player.car.halfWidth ?? 0.88;
    const solid = (p) => floor(p) > 0.15 || !Tokyo.walkable(p, radius);
    const samples = player.car.type === 'cybertruck' ? truckSamples : curbSamples;
    for (const s of samples) {
      const center = offset(q, angle, -sign * s);
      if (!solid(center)) continue;
      let x = 0,
        z = 0;
      for (let i = 0; i < 24; i++) {
        const a = angle + (i * PI) / 12;
        if (!solid(offset(center, a, 0.45))) {
          x += sin(a);
          z -= cos(a);
        }
      }
      if (Math.hypot(x, z) < 0.1) continue;
      const normal = Math.atan2(x, -z);
      return { point: offset(center, normal, -radius), normal };
    }
    return { point: nose, normal: angle + (sign > 0 ? PI : 0) };
  }
  function crash({ point, normal }, other, t) {
    const car = player.car;
    if (car.type === 'bicycle' || other?.type === 'bicycle') {
      if (Math.abs(player.speed) > 1.7) sound?.impact(Math.abs(player.speed), true);
      return;
    }
    const v = other && !other.parked ? other.velocity || 0 : 0;
    const angle = other ? other.angle - player.angle : 0;
    const speed = Math.hypot(player.speed - v * cos(angle), v * sin(angle));
    if (!Tokyo.damage.hit(car, point, speed, t)) return;
    sound?.impact(speed);
    driving.impact(car, player.speed, point, normal, other?.angle ?? 0, v);
    if (other) {
      if (Tokyo.damage.hit(other, point, speed, t) && !other.express && !other.g.userData.patrol) {
        driving.impact(other, v, point, normal + PI, player.angle, player.speed);
        // A spun vehicle is no longer aligned with its NPC lane cursor.
        if (other.impact) other.parked = true;
      }
      other.velocity = 0;
    }
    fares.bump();
    if (car.damage > 0.7) UI.toast('engine');
  }
  function clearDrive(q, angle, t, probe = false, car = player.car) {
    const sign = player.speed < 0 ? -1 : 1;
    const bike = Tokyo.twoWheels(car);
    const axle = bike || car.halfLength ? car.wheelbase / 2 : 1.4;
    const nose = offset(q, angle, sign * (bike ? axle + car.radius : car.halfLength ?? 2.25));
    const clear =
      q.express ||
      (bike
        ? [-axle, 0, axle].every((s) => {
            const point = offset(q, angle, s);
            return floor(point) <= 0.15 && Tokyo.walkable(point, 0.36);
          })
        : freeCar(q, angle, true, car));
    if ((!q.express && !bridge.allowed(car, q, bike ? 0.4 : car.halfWidth ?? 0.97)) || !clear) {
      if (!probe) crash(bike ? { point: nose, normal: angle } : wallContact(q, angle, sign, nose), null, t);
      return false;
    }
    const radius = bike ? 0.36 : car.halfWidth ?? 0.8;
    const front = { ...offset(q, angle, axle), upper: q.upper },
      rear = { ...offset(q, angle, -axle), upper: q.upper };
    front.express = rear.express = q.express;
    for (const other of [...curbside, ...pursuit.patrols, ...motorists]) {
      if (other === car || !active(other)) continue;
      const hit = touches(front, other, radius) ? front : touches(rear, other, radius) ? rear : null;
      if (hit) {
        if (probe) return false;
        // Wait for a gap when a ramp feeds an occupied lane.
        if (player.express && player.express.id !== q.express?.id) return false;
        crash(vehicleContact(hit, other, radius), other, t);
        return false;
      }
    }
    return true;
  }
  function safePose(at, yaw, walkers) {
    if (!clearDrive(at, yaw, 0, true)) return false;
    if (!walkers.length) return true;
    const y = ground(at);
    const { type, halfLength, halfWidth } = player.car;
    const body = { ...at, angle: yaw, type, halfLength, halfWidth };
    return !walkers.some(({ root: { position } }) =>
      Math.abs(position.y - y) < 1.25 && touches(position, body, 0.45),
    );
  }
  // Validate the swept move before committing it, including traffic that
  // spawned or changed direction since the last passing decision.
  function safeMove(q, angle) {
    const count = Math.max(1, Math.ceil(distance(player, q) / 0.55));
    const walkers = q.express ? [] : pedestrians();
    for (let i = 1; i <= count; i++) {
      const f = i / count;
      const at = i === count ? q : {
        x: Tokyo.lerp(player.x, q.x, f), z: Tokyo.lerp(player.z, q.z, f),
        upper: player.upper, express: player.express,
      };
      const yaw = player.angle + delta(player.angle, angle) * f;
      if (!safePose(at, yaw, walkers)) return false;
    }
    return true;
  }
  function hitPedestrian(a, t) {
    const { root } = a;
    const pos = root.position;
    if (!a.recovery) {
      if (
        !player.car ||
        Math.abs(player.speed) <= 1.2 ||
        Math.abs(pos.y - player.car.g.position.y) >= 1 ||
        !touches({ ...pos, upper: player.upper }, player.car, 0.22)
      )
        return false;
      const yaw = root.rotation.y;
      const towardCar = PI / 2 - player.angle + (player.speed > 0 ? PI : 0);
      a.recovery = { time: t, yaw, turn: delta(yaw, towardCar) };
      sound?.impact(Math.abs(player.speed), true);
      player.speed *= 0.62;
      fares.bump();
      pursuit.report();
    }
    return recoverPedestrian(a, t);
  }

  function recoverPedestrian(a, t) {
    const { root, torso, face, limbs, recovery } = a;
    const age = t - recovery.time;
    // Hold each pose for its full duration, apart from the transitions.
    const landed = 0.48;
    const sitStart = landed + 2;
    const seated = sitStart + 0.5;
    const riseStart = seated + 8;
    const standing = riseStart + 0.8;
    if (age >= standing) {
      root.rotation.y = recovery.yaw;
      a.recovery = null;
      a.animate(t, 2, 0, false);
      return false;
    }

    // Keep the feet on the same street level and the path cursor stationary.
    const fall = Tokyo.smoothstep(age, 0, landed);
    const sit = Tokyo.smoothstep(age, sitStart, seated);
    const rise = Tokyo.smoothstep(age, riseStart, standing);
    const down = fall - rise;
    const flat = fall - sit;
    const resting = sit - rise;
    const prop = sin(PI * sit);
    const brace = sin(PI * rise);
    const hips = 0.947 - 0.79 * down - 0.035 * resting;
    a.animate(t, 2, 0, false);
    root.rotation.y = recovery.yaw + recovery.turn * down;
    torso.position.y = hips;
    torso.rotation.z = (PI / 2) * flat + 0.12 * resting - 0.76 * brace;
    face.rotation.z = -0.08 * flat - 0.24 * resting + 0.36 * brace;
    for (const { s, hip, knee, ankle, shoulder, elbow, bag } of limbs) {
      // Draw the heels in before standing. Each leg has two 43 cm segments.
      const stride = 0.046 * s * (1 - down) + 0.856 * flat + (0.63 + s * 0.05) * resting * (1 - 0.75 * brace);
      const bend = Math.acos(clamp(Math.hypot(hips - 0.094, stride) / 0.86, 0, 1));
      hip.position.y = hips;
      hip.rotation.z = Math.atan2(stride, hips - 0.094) + bend;
      knee.rotation.z = -2 * bend;
      ankle.rotation.z = -hip.rotation.z - knee.rotation.z + 1.35 * flat;
      // Tuck the arms while sitting up, then plant the hands behind the hips.
      shoulder.rotation.z = -0.14 + 0.09 * flat - 0.73 * resting - 0.65 * prop + 1.45 * brace;
      elbow.rotation.z = 0.25 + 0.13 * resting + 1.56 * prop;
      if (bag) bag.rotation.z = -shoulder.rotation.z - elbow.rotation.z;
    }
    return true;
  }
  // Keep the two carriageways independent even when their projections overlap.
  function expressTraffic(observer, dt) {
    const { roads, pose, nearest, sample } = Tokyo.express;
    const positions = roads.map((r) => nearest(r, observer));
    const entry = Tokyo.express.tracks[player.express?.id];
    for (const c of motorists) {
      if (!c.g.visible) continue;
      const { id, s, side } = c.express;
      const road = roads[id];
      if (Math.abs(positions[id] - s) > 175 || distance(observer, c) > 190) {
        c.g.visible = false;
        continue;
      }
      let gap = Infinity;
      for (const lead of [player, ...motorists]) {
        if (lead === c || (lead !== player && !lead.g.visible) || lead.express?.id !== id) continue;
        if (Math.abs(lead.express.side - side) < 1.93 && lead.express.s > s)
          gap = Math.min(gap, lead.express.s - s);
      }
      // Reserve space before the two paths converge. Cars already
      // alongside the ramp clear it without stopping in the merge.
      if (entry?.road === road && side < 0) {
        if (entry.entry && entry.length - player.express.s < 70 && s < entry.join - 25)
          gap = Math.min(gap, entry.join - 19 - s);
        if (!entry.entry && player.express.s < 18 && s < entry.join + player.express.s)
          gap = Math.min(gap, entry.join + player.express.s - s);
      }
      const old = c.velocity;
      const speed = Math.min(c.pace * driving.grip(), Math.sqrt(12 * Math.max(0, gap - 6)));
      c.velocity = Math.min(old + dt * 4, speed);
      const at = s + c.velocity * dt;
      if (at > road.length) {
        c.g.visible = false;
        continue;
      }
      const q = pose(road, at, side);
      placeCar(c, q, q.angle, true);
      driving.animate(c, dt, c.velocity, (c.velocity - old) / dt, c.velocity < old);
    }
    for (const road of roads) {
      const s = positions[road.id];
      if (distance(observer, sample(road, s)) > 135) continue;
      for (let lane = 0; lane < 2; lane++) {
        const side = lane ? -Tokyo.express.leftLane : Tokyo.express.leftLane;
        const inLane = motorists.filter(
          (c) => c.g.visible && c.express.id === road.id && c.express.side === side,
        );
        const start = Math.max(0, s - 150),
          end = Math.min(road.length, s + 150);
        for (const at of inLane.length ? [start, end] : [s - 105, s - 29, s + 53, s + 131]) {
          if (at < start || at > end || inLane.some((c) => Math.abs(c.express.s - at) < 74)) continue;
          const q = pose(road, at, side);
          if (distance(player, q) < 12) continue;
          let c = motorists.find((c) => !c.g.visible);
          if (!c) {
            c = templates.get([3, 2, 5, 8, 7, 9][motorists.length % 6])();
            motorists.push(c);
            occupants.setDriver(c, true);
          }
          c.g.visible = true;
          c.pace = c.velocity = lane ? 22 : 15;
          if (c.damage) Tokyo.damage.reset(c);
          placeCar(c, q, q.angle, true);
          inLane.push(c);
        }
      }
    }
  }
  function updateTraffic(dt, t, rain) {
    const observer = focus();
    expressTraffic(observer, dt);
    if (distance(observer, center) > 27) {
      populate(false);
      parkNearby();
    }
    for (const c of curbside) {
      if (c === player.car || !active(c) || !c.impact) continue;
      driving.slideAfterImpact(c, c, dt, (q, angle) => clearDrive(q, angle, t, true, c));
      placeCar(c, c, c.angle, true);
    }
    for (const c of parkedCars) if (active(c) && c !== player.car && !c.impact) driving.animate(c);
    cars.forEach((c) => {
      if (c === player.car) return;
      if (c.flow && !active(c)) {
        c.retry = (c.retry || 0) - dt;
        if (c.retry <= 0) {
          c.retry = 0.85 + streamRandom() * 1.5;
          spawn(c, true, false);
        }
        return;
      }
      if (!active(c) || distance(c, c.parked ? player : observer) > (c.flow && !c.parked ? 124 : 146)) {
        if (!c.parked || distance(c, player) > 146) spawn(c, true, false);
        return;
      }
      if (c.parked) {
        if (!c.impact) driving.animate(c);
        return;
      }
      // Replenish cross streets while waiting at a light. Never move a
      // visible nearby car just to fill a spawn slot.
      if (
        c.flow &&
        distance(c, observer) > 64 &&
        cos(c.angle - bearing(c, observer)) < -0.55 &&
        cos(observer.view - bearing(observer, c)) < 0
      ) {
        spawn(c, true, false);
        return;
      }
      const q = drivers.advance(c, dt, t);
      if (q && !Tokyo.express.underRamp(q)) placeCar(c, q, q.angle, true);
      else spawn(c, true, false);
    });
    people.forEach((a) => {
      if (!a.root.visible || distance(observer, a.root.position) > 106) {
        spawn(a, false, false);
        return;
      }
      if (hitPedestrian(a, t)) return;
      const s = a.s + dt * a.dir * a.pace;
      const p = along(a.path, s, a.lateral);
      p.upper = bridge.elevated(p, p.angle);
      if (
        s < 0.15 ||
        s > a.path.length - 0.15 ||
        Tokyo.express.underRamp(p) ||
        !Tokyo.walkable(p, 0.21) ||
        curbside.some((c) => active(c) && touches(p, c, 0.2))
      ) {
        a.dir *= -1;
        return;
      }
      a.s = s;
      a.root.position.set(p.x, ground(p) + 0.012, p.z);
      a.root.rotation.y = PI / 2 - p.angle + (a.dir < 0 ? PI : 0);
      a.travel += dt * a.pace;
      a.animate(t, rain, a.travel);
    });
  }
  function step(dt, t, input) {
    // Hold the traffic and the job while the officer takes over the scene.
    if (pursuit.arrest) {
      if (pursuit.step(dt, t)) player.caught = true;
      return;
    }
    const { drive, turn, strafe, run, looking, look } = input;
    const car = player.car;
    if (!drone.active) {
      player.view += look * dt * 1.9;
      if (!looking && (drive || strafe) && Math.abs(player.pitch) > 0.21) player.pitch *= Math.exp(-dt * 4);
    }
    if (drone.active) {
      player.speed = 0;
    } else if (car?.type === 'bicycle') {
      Tokyo.pedal(player, dt, input, (q, angle) => clearDrive(q, angle, t), driving.grip());
      placeCar(car, player, player.angle, true);
    } else if (car) {
      const controls = fares.busy ? { ...input, drive: 0, turn: 0, brake: true } : input;
      const command = pilot.controls(controls, dt, t);
      car.auto = pilot.active;
      driving.drive(player, dt, command, (q, angle, probe) =>
        pilot.active && !probe ? safeMove(q, angle) : clearDrive(q, angle, t, probe),
      );
      placeCar(car, player, player.angle, true);
    } else {
      player.view += turn * dt * 2.13;
      const pace = (run ? 5.6 : 2.21) / Math.max(1, Math.hypot(drive, strafe));
      const q = offset(player, player.view, drive * pace * dt, strafe * pace * dt);
      const prev = { x: player.x, z: player.z };
      if (canWalk(player, q)) Object.assign(player, q);
      else for (const k of ['x', 'z']) {
        const slide = { ...player, [k]: q[k] };
        if (canWalk(player, slide)) {
          player[k] = q[k];
          player.upper = slide.upper;
        }
      }
      const d = distance(player, prev);
      player.walk += d;
      player.speed = d / dt;
      const heading = d > 0.0001 ? bearing(prev, player) : player.view;
      player.angle += delta(player.angle, heading) * Math.min(1, dt * 13);
    }
    const rain = lighting.uniforms.rain.value ? 1 : 2;
    hero.root.visible = !car;
    hero.root.position.set(player.x, ground(player) + 0.01, player.z);
    hero.root.rotation.y = PI / 2 - player.angle;
    hero.animate(t, rain, player.walk, player.speed > 0.05);
    if (drone.active) {
      for (const { shoulder, elbow } of hero.limbs) {
        shoulder.rotation.z = 0.52;
        elbow.rotation.z = 1.42;
      }
      hero.face.rotation.z = -0.26;
    }
    updateTraffic(dt, t, rain);
    occupants.step(dt, t, input);
    if (pursuit.wanted) {
      pursuit.step(dt, t);
      if (pursuit.arrest) {
        pilot.cancel();
        updateHeadlights(null);
        return;
      }
      if (!pursuit.wanted && car && isWorkVehicle(car) && !fares.target) fares.begin();
    }
    const detour = !!player.express || (pilot.active && pilot.destination !== fares.target);
    if (!player.caught && fares.step(dt, t, rain, detour)) handOver();
    updateHeadlights(player.car);
  }
  // Just outside the windscreen, slightly to the right of centre. Match
  // each bonnet's height without changing the pedestrian or chase camera.
  const eyeHeight = { tesla: 1.33, cybertruck: 1.655, sport: 1.33, sedan: 1.38, suv: 1.47, taxi: 1.48 };
  function follow(camera, first, clock) {
    if (pursuit.arrest) {
      bodyVisible(true);
      occupants.follow(camera, false);
      return pursuit.follow(camera);
    }
    if (drone.active) {
      bodyVisible(true);
      drone.follow(camera, clock);
      if (!drone.docking) return;
      first = false;
    }
    const p = player;
    let pitch = drone.docking ? 0 : p.pitch;
    const car = p.car;
    const bike = Tokyo.twoWheels(car);
    if (occupants.follow(camera, first)) return;
    if (first) {
      bodyVisible(false);
      if (car) {
        const look = delta(p.angle, p.view);
        car.g.visible = Math.abs(look) < PI / 2;
        if (car.type === 'bicycle') {
          car.body.localToWorld(camera.position.set(-0.18, 1.59, 0));
          pitch -= 0.235;
        } else if (bike) {
          car.g.localToWorld(camera.position.set(-0.156, 1.508, 1.03 * sin(car.body.rotation.x)));
          camera.position.y += car.body.position.y;
          pitch += car.body.rotation.z * 0.4 - 0.113;
        } else {
          // The driver sees the projected beams, not the front-facing glare.
          for (const lens of car.headlamps) lens.visible = false;
          car.body.localToWorld(camera.position.set(car.type === 'cybertruck' ? 1.43 : 0.86, eyeHeight[car.type], 0.2));
        }
        pitch += cos(look) * (car.g.rotation.z + car.body.rotation.z * 0.6 - 0.046);
      } else camera.position.set(p.x, ground(p) + 1.64 + 0.025 * sin(p.walk * 5.3), p.z);
    } else {
      const length = bike ? 5.32 : car ? 8.4 : 4.47;
      const targetY = car ? car.g.position.y + 1.25 : 1.23 + ground(p);
      const tilt = clamp((car ? 0.273 : 0.186) - pitch, -0.064, 0.99);
      let d = length * cos(tilt);
      for (let s = 0.34; s < d; s += 0.23) {
        if (!p.express && blocked(offset(p, p.view, -s), 0.19)) {
          d = Math.max(0.12, s - 0.22);
          break;
        }
      }
      const eye = offset(p, p.view, -d);
      const y = targetY + Math.tan(tilt) * d;
      camera.position.set(eye.x, p.express ? y : bridge.ceiling(p, eye, y), eye.z);
      pitch -= car ? 0.146 : 0.065;
      bodyVisible(d >= (p.store ? 3.2 : 1.22) && pitch <= 0.36);
      if (car) car.g.visible = d >= (bike ? 1.38 : 2.85);
    }
    camera.rotation.set(pitch, -p.view, 0, 'YXZ');
  }
  return {
    player,
    drone,
    reset,
    step,
    enterExit,
    interaction,
    follow,
    scooters,
    bicycles,
    makeBike,
    cars: curbside,
    people,
    pilot,
    motorists,
    displaced: occupants.drivers,
    fares,
    pursuit,
  };
};
