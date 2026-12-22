# Hydratation City — developer handoff

Hydratation City is a free-roaming 3D city game for the browser. Players can walk, drive, ride as passengers, fly a drone, explore houses, take jobs and evade police. Solo play works independently of the optional private multiplayer server. Keep the spelling **hydratation-city** in URLs, paths and storage keys.

## Start here in a new chat

1. Read the repository's [AGENTS.md](../../../AGENTS.md) for project conventions. This singular `AGENT.md` describes the game. The owner usually communicates in Brazilian Portuguese.
2. Check `git status --short` and inspect the working tree, including untracked modules and tests. At handoff, the city layout, GPS and drone work were local changes. A fresh clone may lack them. Preserve unrelated edits.
3. Run the game and reproduce the requested behavior. The [Portuguese player guide](../../../scripts/hydratation-city.md) covers mechanics in more detail. Its older world statistics and interior descriptions predate the latest layout. The local, Git-ignored `PROMPT.md` contains the original design brief. Use the current code and tests to establish what ships.
4. Follow a change through simulation, rendering, UI, persistence and multiplayer where applicable. The latest completed work added a visible quadcopter with two flight speeds.

## Run locally

Run shell examples from the **vc repository root** unless indicated. From this directory, `cd ../../..` gets there.

```sh
(cd page && python3 -B ../scripts/dev_server.py 8914)
```

Open [the solo game](http://127.0.0.1:8914/game/hydratation-city/). Reuse an existing server on that port if it already serves this checkout. The collection also links to the game from [page/index.html](../../index.html), card #147 at handoff.

The client uses native ES modules with no bundler or client install step. [index.html](index.html) pins Three.js 0.164.1 and its addons through an import map. Use HTTP, WebGL 2 and an internet connection for the first load. The static server serves the whole `page/` tree, including shared assets. Multiplayer requires a different server, described below.

## First play and controls

A new solo player starts on foot outside lot 0 in Nova, near I-2, with a garage, zero cash and no mandatory objective. The initial clock reads 16:00. A solo day lasts 60 real minutes of simulation. Find a stopped vehicle and use the displayed action. For a non-driving tour, launch the drone or board a stopped NPC car as a passenger.

| Context | Controls |
| --- | --- |
| General | WASD or arrows to move, Shift to run, drag to look, F for the displayed action, M for the map, ? for help, V for sound. Enter opens room chat. |
| Vehicle | W accelerates, S or ↓ brakes and then reverses when held, X also reverses, A/D steer. Turn and press Space at 30 km/h or above for a handbrake drift. E drifts toward the steering input (right by default). In combustion vehicles, hold Q to free-rev and coast. From rest, build revs with Q then press W for a short wheelspin launch (RPM then ▲ on touch). All Teslas have silent motors and ignore Q. 1 and 2 select low and high gear. |
| City life | F3 opens the marina, property, shift, night race and cooperative bank menus. Drivers can also change radio stations. |
| Camera | C switches views. In the cabin, dragging turns the driver's or passenger's head independently of the dashboard. R or double-click recenters. |
| Parking | B or Top view gives drivers an overhead view when stopped, reversing or driving forward at up to 20 km/h. In reverse, colored guides trace both rear corners at the current steering angle. B, C or exceeding 20 km/h forward restores the previous camera. |
| Passenger | G boards an available front seat. F requests or cancels a stop while moving, then exits when stopped on a suitable road. |
| Electric autopilot | P starts or cancels. Choose a destination on the map. Manual driving input takes over. The optional Hacked Bad Boy mode uses high gear, overtakes and may drift, cross the center line or use a clear sidewalk. |
| Drone | B launches outdoors on foot. W/S move forward and back, A/D strafe, left/right arrows turn, E climbs and Q descends. Drag to turn and tilt. C toggles chase and onboard views. R or the center button resets the angle. B, H or F recalls. |

The drone starts in precision mode (**1**, 10 m/s or 36 km/h). Fast mode (**2**) reaches 32 m/s, about 115 km/h. Vertical limits are 5 and 16 m/s. Height is constrained to 2–200 m above terrain. The HUD shows relative height and horizontal speed. The player's body stays on the ground. The drone uses the same input keys as cars, so dispatch by context in `command()` and `move()`. Test both keyboard and touch.

## World and navigation

Coordinates are in meters. X increases east, Z increases south and Y is elevation. Heading `a` is in radians, with zero facing east. Forward on the map is `(cos(a), sin(a))`. Simulation velocity is in m/s. Multiply by 3.6 for km/h. `dist()` uses X/Z only. Check height and floor when two roads overlap.

The world measures 10 × 15 km. The original 10 × 10 km map keeps its origin. The sea extends from Z 5,000 to 10,000 m. The city extends from −1,600 to +1,600 m on each axis, with a 200 m main grid. District boundaries follow X and Z at ±600 m. Names stay the same in all three languages.

| North to south | West | Center | East |
| --- | --- | --- | --- |
| North | 1 · Porto | 2 · Sora | 3 · Nori |
| Middle | 4 · Lima | 5 · Central | 6 · Mira |
| South | 7 · Delta | 8 · Laguna | 9 · Nova |

- **Central** has towers, shops, the dealership, bars and a mixed vehicle fleet. Both banks of the river have promenades and small plazas through Sora, Central and Laguna.
- **Sora and Laguna** have large villas, gardens, occasional pools, more trees and premium cars.
- **Lima and Mira** have two- and three-story homes, gardens and some internal streets.
- **Porto, Nori, Delta and Nova** have smaller homes, trailers, low-rise apartments, irregular side streets, inexpensive cars, motorcycles and one scrapyard each.
- **Nova** contains all 42 player lots in its northwest. Lot 0 is at X 636, Z 766. Each player house has a living room, kitchen, bathroom, stairs and two upstairs bedrooms. Visiting another house grants no ownership. Apartment, villa and penthouse addresses are assigned by lot in `properties.js`.

Traffic drives **on the left**. Seven avenues have three lanes each way. The east–west road at Z 0 continues beyond the city. The other six segments form a rectangle at ±1,200 m plus north–south avenues at X ±600 m within it. The current generator produces 123 internal streets and 28 signalized junctions.

The elevated rings are I and II. Ten named accesses have ramps in both directions. NW, NE, SW and SE link II to the outer regional circuit R. Use `world.js` exports `paths`, `accesses`, `point()`, `nearby()` and `floor()` to resolve road geometry and transitions. `G` is ground. Houses use `H0`, `HS` and `H1`. Preserve path IDs and player lot numbers across saves.

The full map is north-up. Drag to pan, use the slider or wheel to zoom, click to preview a dotted route and choose **Mark** to commit. Closing discards the preview. Shortcuts select directly. The minimap rotates with the player or drone and has a rotating north indicator. Both maps support a generated terrain layer. Displayed X/Z coordinates round to 3 m. Saved places retain elevation and floor. `app.js` resolves the active autopilot target, manual pin and job destination in that order.

## Gameplay rules worth preserving

| System | Current behavior |
| --- | --- |
| Restaurant | Maré is near (−128, −26). Open the striped door, talk to the clerk, borrow a car, motorcycle or bicycle, then deliver to Alto 48 near (488, −6) for $600. The loan ends on completion or cancellation. |
| Other jobs | A courier motorcycle with an orange box can collect food outside Maré and earn $600. Taxi jobs require a taxi and pay $500. The regional race pays $4,200 after four stages. The heist job pays $1,300 and targets a scrapyard. |
| Vehicle sale | Stop, request and accept an offer, then bring that exact vehicle to a yellow bay. GPS suggests the nearest scrapyard. Any of the four accepts it. F completes the sale at the wheel or on foot inside the same yard with the driver's seat empty. Check `handoffCar()` and `credit()` before changing this flow. |
| Shops and bars | Aura Auto sells 13 models from 08:00 until 20:00. The Lancer Evo IX, Supra Mk4, GT-R R35 and RX-7 FD have six finishes each and a second car parked across the boulevard. The Vezel RS in black and red is parked to the east of the entrance. The Model Y demonstrator is on the north side of the boulevard opposite the dealership, near X −305. At night players may steal showroom cars. Stock replenishes at opening. TSUBOHACHI, TORIKIZOKU and HYDRATATION DEPARTMENT sell beer, fries and fried chicken. Players can also raise a glass for free. Central sells handguns. Delta sells a machine gun, sniper rifle and rocket launcher. Use I for the backpack, Space to fire, F to rob nearby civilians, H to holster and C to zoom. |
| Garage | The home destination leads to the porch on foot and the garage by vehicle. Parking stores a vehicle. Garage purchases include cars, an outfit, property and a business. The business earns $80 per 1,800 simulation ticks while online. Repairs cost $100. |
| Underglow | Laguna Tuning charges $350 once. Stopped drivers can edit the installed kit through Actions, including the $70 rental extra. The boolean `mods.neon: true` still means steady cyan. Configured kits retain `{ mode, color, on }` even when off. Keep the mode indices in `speedway.js` stable for room actions. The live preview and in-world light share `underglow.js`. |
| Police | Theft schedules one patrol after 10 s with a 500 m escape radius. Each fatal pedestrian impact schedules two after 10 s and raises the radius to 1 km. The cap is ten. Police can arrest on foot or in a vehicle within 7 m below 2 m/s for 2 s with a clear approach. Arrest takes the player to the police station in Central, cancels the job and deducts up to $150. The player walks out to the sidewalk automatically. |
| Collisions | NPCs brake for pedestrians. Impacts can knock people down. Cars and motorcycles climb curbs and low medians, deflect on glancing impacts and take damage. Above 200 km/h, a car hitting at least 30° from the surface rolls. An ambulance transports occupants to the hospital, with a $1,000 charge per person and negative balances allowed. After admission, the repaired car goes to a free outdoor bay at Aura Auto, where anyone can steal it at any hour. Severe impacts can break poles or fence panels. Falling into the river triggers sinking and recovery on a free bank. |

## Where to change the code

Start with [app.js](app.js), [core.js](core.js), [world.js](world.js) and [view.js](view.js). The browser and room server import the same simulation. Keep its dependency tree free of DOM and Three.js requirements.

| Concern | Entry points and responsibilities |
| --- | --- |
| UI and main loop | `index.html`, `styles.css`, `app.js`. Follow `launch()`, `input()`, `act()`, `after()`, `hud()`, `goal()` and `map()`. `strings.js` stores each message as key, English, Portuguese and Japanese separated by pipes. |
| Rules and state | `core.js` creates worlds, joins players, simulates traffic, handles jobs, sales, seats, flight and recovery. `action(w,p)` chooses the F prompt. `command(w,p,key)` validates and executes it. Check both when an action appears but does nothing. |
| City life | `city-menu.js`, `expansion-strings.js`, `events.js`, `properties.js`, `rescue.js` and `radio.js`. Coastal geometry and sailing use `shore.js`, `harbor.js` and `coast-view.js`. |
| Roads and neighborhoods | `world.js`, `districts.js`, `alignments.js`, `roadbed.js`, `roadside.js`. Rendering lives in `streets.js`, `expressway.js`, `medians.js` and `boulevard.js`. Keep visible geometry, collisions, lane offsets, signals, traffic and route nodes aligned. |
| Weapons | `weapons.js` defines the catalog, hit tests, damage and robbery. `core.js` owns purchases and wreck recovery. `arsenal.js` loads `models/weapons.glb` when a weapon is first in play and lists where each one is held, its sights and its muzzle. It draws plain shapes if the file is missing. `weapon-view.js` places the weapon in both views and draws the effects. `grips.js` is generated and holds both wrists of each body on each weapon. In third person `armed()` in `people.js` raises the arms of the actor. In first person `ownArms()` draws only sleeves, arms and hands with materials that the near plane and walls do not cut. Every shot leaves from `sightHeight` along the player's heading, so `sightline()` finds where it would land and the reticle moves there in third person. The view changes to first person while a wall leaves no room behind the player. On foot while armed, negative brake triggers fire and lift carries normalized pitch. |
| Residents | `stroll()` in `core.js` walks each route. `walkway()` describes the stretch, its centre line and the side away from traffic: Central, the shops, the river and the street in front of Nova's houses. `neighbors()` adds Nova's residents once to new and older saves. `habits.js` adds breaks: phone, call, leaning on a tree, post or wall, watching the river and pairs talking. A break lives in `person.habit` with a stage (`go`, `stay`, `back`), so saves and rooms carry it, and `homeward()` keeps the direction of the route while the person turns. Breaks need a player within 150 m, dry weather and a clear spot. `pause()` in `models.js` and the gestures in `people.js` draw them. Turning the head to a player nearby is only drawn, in `notice()` of `view.js`. |
| Jumping and climbing | `footing.js` gives players on foot, on a board or on inline skates a height of their own. `leap()` starts a jump (`input.jump`, one per press, `p.sprung`), `settle()` applies gravity once per tick, `footStep()` decides if a step is free and `support()` returns the highest surface under the feet. State is `w.jumps[lot] = { vy, at, base, edge }`, shared by rooms like `w.gestures`. Low things (`lowWalls()`, fixtures under 1.5 m, benches, planters, yard fences, crossing rails, bollards, cars) are floor when they are at most one step up (`climb` 0.32 m; in the air `hands` 0.66 m on foot, `wheels` 0.38 m) and block otherwise. NPCs keep the flat rules of `clearStep()`. `car-tops.js` holds the outline of every car body in centimetres, measured on the 3D models: add a profile with each new body type. Everything is off when `w.jumps` is missing, so a room on an older server keeps Space as the brake. `planters()` is also what `architecture.js` draws. Pose: `vault()`/`spring()`/`glide()` in `models.js`, `air` and `dip` in `people.js`; the camera follows the height above ground with a delay (`raised` in `view.js`) and `room-motion.js` extrapolates the arc of other players |
| Gestures | `gestures.js` lists the gestures of players (wave, dance, celebrate) and the benches where they can sit. Entries live in `w.gestures` by lot, next to `w.skating`, so rooms share them without a change to the room server. `updateGestures()` ends an entry when the player falls, draws a weapon, gets in a vehicle, moves away or leaves. A walk stops everything but a wave. `canGesture()` is false on a server without `w.gestures`, which hides the actions. `view.js` swings the camera to the front and `app.js` lets a drag orbit it. `rejoice()` in `models.js` times the poses, and `people.js` places the arms. The waving hand is the `skin.hold.wave` piece. When a bench is added to the scenery, add it to `benches` |
| Paramedic shift | `medic.js` holds the rules, without Three.js: it picks the call (`nextCall()`), and runs the examination, the treatments, the stretcher, the patient's condition and the pay. The state lives in `p.activity` (`role` 0), so rooms send it as they do for the other shifts. `events.js` hands role 0 over to it and passes the tools it needs from `core.js`. A patient is a pedestrian taken from `w.people`, somebody knocked down nearby, or an extra person at a corner. `lying()` keeps trees, posts and railings away from the patient, the paramedic and the stretcher. `coast-view.js` draws `casualty()` and `view.js` runs `stretcher()` on the player's ambulance, both from `emergency.js`. The `aid` pose in `models.js` is the paramedic on one knee. The treatment buttons are `#care`, with keys 1, 2 and 3. Nobody dies: at 0% another team takes the call. |
| Photo mode | `photo.js` holds the free camera (`freeCamera()`, without Three.js, so the tests run it alone) and the controls (`photoMode()`). `app.js` opens it with F4 or from Actions. While it is on, `frame()` draws the scene stored in it with a fixed time and `delta` 0, `input()` returns a player at rest (a car brakes) and the keys, stick and drags go to the camera. Solo games pause. A room goes on, so the scene is a `structuredClone()` of the world. `view.js` places the usual camera first, hands it over through `cam.photo.place()` and uses `hides()` and the ground height to keep it out of walls. The camera stays within 25 m because shadows, details and collisions are centred on the player. To save, one frame is drawn 3840 px wide (2560 on touch) and `toBlob()` runs in the same task, since the drawing buffer is not preserved. Touch devices get the share sheet and others a download. Nothing is stored. |
| Movement and impacts | `handling.js` handles vehicle dynamics and suspension. `drivetrain.js` selects body variants, gear limits and instruments. `contacts.js` checks occupancy and damage. `damage.js` renders breakage and dents. `police.js` tracks incidents, escape and arrest. |
| Map and driving assistance | `navigation.js` draws the chart and handles map controls. `map-terrain.js` draws the satellite layer. Compare ordinary `world.route()` with `pilot-route.js` for lane-aware routes. `pilot.js` produces driving inputs. |
| Buildings and interiors | `architecture.js`, `homes.js`, `venues.js`, `interior.js`. `house-plan.js` shares room, stair, furniture and camera geometry. Check the corresponding footprints and interaction distances in `world.js` and `core.js`. |
| Characters | `people.js` loads `models/people.glb`, merges body, hair and clothes into one skinned mesh per person, and drives the skeleton. `residents.js` decides who a person is and what they wear from a stable ID. `person()` in `models.js` still owns the joint groups for every special pose. `people.js` follows them through inverse kinematics, so change a pose there. `occupant()` bakes drivers and passengers into static meshes. The older primitive figures appear only until the pack loads, or if it fails. Sources and the rebuild command are in [models/CREDITS.md](models/CREDITS.md). `character.js` packs the player's body, skin, face, eyes and details into a five-character code in `p.hair.me`, so saves, rooms and every view carry it with the hair. `shapeLook()` in `barber.js` applies the `me:` order. A room action key holds at most 18 characters. Rooms accept the order when `w.characters` is set, which needs a server restart after an update. |
| Models and cameras | `view.js` manages the scene, streamed cells, actors and camera. `models.js`, `coachwork.js`, `vehicle-parts.js`, `cab.js` and `pickup.js` build vehicles and people. `cockpit.js` owns the fixed 3D dashboard and mirrors. `drone.js` builds and animates the aircraft and positions its camera. |
| Windows and shops | `facades.js` shows a room behind the glass of a flat wall: the shader follows the line of sight into a box with a back wall, furniture, blinds and a ceiling light. `windows()` serves the towers in `architecture.js` and sets the glass 20 cm into the wall, `homeWindow()` serves the houses and `shopWindow()` has one interior per brand. There is no extra geometry. Rooms fade into the drawn windows between 78 and 120 m (36 and 55 m on touch devices) and the Low preset only uses the drawn ones, so the lamps of both come from the same table (`rooms` in `architecture.js`). `vPlot` gives each building its own tone and dirt. |
| Street wear | `street-wear.js` adds repairs, cracks, tyre tracks and oil to the asphalt, chips the paint and draws the joints of the curbs. `streets.js` marks the paint through the fourth channel of the vertex color (0 wears off, 0.5 is a curb, 1 stays) and passes the lanes in the `lane` attribute. Highways, runways and the speedway stay clean. The iron covers are quads placed in `streets.js`. `grime.js` is the noise shared by walls and streets. Asphalt is a matte, sun-bleached grey (`view.js`). One block in seven has a darker stretch that was laid again, chosen from the position alone. |
| Bridges over the river | `bridgeRise()` in `world.js` lifts the road. The terrain mesh passes level below it (`groundLevel()` in `ground.js`), because its grid is too coarse for the curve and would rise through the road. `approachSlopes()` draws the grass beside each approach at the height people walk on. `boulevard.js` tilts the slab and closes the abutments. `bridges-ui` checks all of this on the real meshes. |
| Surface relief | `relief.js` adds photographed relief to brick, concrete, stucco, paving and roof tiles on top of the drawn colors. Wrap a material with `relief(material, { surface, metres, depth, tint, stain, joint })`, or use `stucco()`, `cast()` and `roofing()` for plain colored walls, concrete and hip roofs. The Low preset skips the photos and shows the drawn colors, as does any preset if a photo fails to load. The photos are CC0 and shared with House Planner, credited in [CREDITS.md](../../assets/house-planner/textures/CREDITS.md). Add any new photo to the texture list in `standalone.js`. `groundPhoto()` loads the photos of the streets and lawns: their mean colour stands in until they arrive and a failed download is tried again. |
| Environment | `ground.js`, `landscape.js`, `lighting.js`, `weather.js`, `reflections.js`, `finish.js` and `quality.js`. Preserve Auto, Low, Balanced, High and Ultra. Visual quality changes must leave simulation timing and grip consistent. |

| Sound | `audio.js` owns the output, footsteps, tyres, weapons, impacts, siren and wind. `engine-sound.js` plays the engines: the vehicle of the player and the six nearest ones in traffic, including other players. Each entry of `engines` names a recording in `audio/`, the speed it reaches there and how many gears are heard. The loops of a recording play together at the rate of the current revs and fade into each other. `gearbox()` shifts for the ear only, never for the physics, and `tachometer` in `drivetrain.js` makes the needle follow it. Recordings load when a vehicle that needs them is near. Until then, or on a host without them, the player hears synthesised harmonics. Teslas have tyre noise only. `app.js` passes the camera heading and whether it is in a cabin or a building. |

### Common debugging paths

- **A prompt appears but F does nothing.** Trace `action()` → `act()` → `command()` → `after()`. In a room, also inspect the server result and the next authoritative snapshot. For sales, compare the offer vehicle ID, bay, driver, speed and floor.
- **An invisible object blocks movement.** Check `solid()`, `wall()`, `clearStep()`, `roadsideHits()` and the active floor before changing model dimensions. For an aircraft, use `flightBlocked()`. A route line alone does not prove a vehicle fits.
- **A new feature only works in a fresh game.** Compare `world()` with `restoreCrowd()`. Preserve sold vehicles, stored cars, balances and existing lots when adding new population passes.
- **A change only works in solo.** Check which origin served the page, the server's `VC` path and the loaded simulation version. Check whether `sendState()` includes the new field for the intended recipients.

### Simulation and rendering

- `world()` constructs a serializable state. `join()` assigns a persistent lot. Players live in `w.players`, vehicles in `w.cars`, NPC pedestrians in `w.people` and damaged street objects in `w.broken`. Link occupants, offers and jobs by stable IDs. `p.receipts` prevents duplicate payments.
- `step()` advances one fixed 1/30 s tick. The browser accumulates elapsed time in the animation loop. A modal pauses solo simulation. Rooms continue running. `motion.js` interpolates visual poses between ticks.
- The server owns room state. The client predicts movement with `move()`, receives snapshots, merges changed cars and removals, then replays pending inputs newer than the acknowledged sequence. `room-motion.js` aligns vehicle rendering on a shared timeline with up to 200 ms of prediction. Keep visual corrections out of saves and collision checks.
- `scripts/build_hydratation_people.py` generates `models/people.glb` in Blender from two CC0 packs that are not in the repository. Dyes, build, weave and wear are applied at runtime, so new colors need no rebuild. Each piece has a detailed mesh for people within about 25 m and a `.far` version for the rest.
- `scripts/build_hydratation_weapons.py` generates `models/weapons.glb` the same way from five CC0 models. Weapon space is metres with the muzzle along +X, up along +Y and the origin inside the grip. `glb.js` reads both packs.
- `scripts/build_engine_sounds.py` cuts the engine loops in `audio/` and writes `engine-loops.js` from recordings that are not in the repository. `audio/CREDITS.md` links them.
- `scripts/build_hydratation_grips.py` closes both hands of each body around each weapon in `models/weapons.glb`: skin rests on the weapon and never sinks in more than about 5 mm. It writes the finger joints to `scripts/hydratation_people/grips.json`, which `people.glb` bakes into the `skin.hold.*` pieces, and the wrists to `grips.js`. After changing the shape or origin of a weapon, run it and then rebuild `people.glb`.
- `kit.js` is generated from `scripts/sculta/hydratation-city.sculta`. Regenerate it with `python3 -B scripts/build_hydratation_kit.py` from the repository root when the source changes.

## Saves, offline behavior and multiplayer

| Data | Location |
| --- | --- |
| Solo world | IndexedDB `HydratationCityDB`, version 1, store `saves`, row `id: 'solo'`. The local player ID is `local`. |
| Browser preferences and saved places | localStorage `vc.hydratationCity.prefs.v1` and `vc.hydratationCity.places.v1`. Language and theme use `app_lang` and `app_theme`. |
| Multiplayer identity | IndexedDB `HydratationCityIdentityDB`, store `identity`, key `active`. Use the encrypted export/import in Rooms to transfer it. Keep it excluded from general backups. |
| Reconnect token | sessionStorage `vc.hydratationCity.room.v1`, scoped to the tab. |
| Room worlds | SQLite `data/worlds.sqlite` in the separate server project by default. Each room has its own clock, weather, players and vehicles. |

[identity.js](identity.js) signs a server challenge using the browser's P-256 key. Without Web Crypto the player joins as a guest. Importing an identity replaces the active key. Export the current identity first if it will be needed again.

Browser data belongs to the exact origin. Switching ports, hostnames or protocols can make an existing save appear missing. Solo and room progress remain independent. The current world version is `hc-1`. Add idempotent migrations in `restoreCrowd()` when introducing persisted fields or changing locations. Test loading an old save twice. A version mismatch can prevent loading entirely.

For new persistent browser data, update [the backup utility](../../utils/backup.html) and its regression test. Keep private identities and tokens out of snapshots, screenshots and logs.

[standalone.js](standalone.js) caches the game and pinned dependencies after a successful first load in a secure context. The desktop shell can own the worker instead. Add new runtime modules to the worker's module list and regenerate the desktop manifest with `python3 -B scripts/build_offline_manifest.py`. Review the generated diff for unrelated changes. Keep room endpoints and identity requests outside the cache. The worker serves `people.glb` and `weapons.glb` from the cache first and refreshes them for the next visit, so reload twice after rebuilding one. Both packs are optional: a host that does not serve `models/people.glb` gets the older built-in characters, and one without `models/weapons.glb` gets plain weapon shapes, online and offline. The room server lists its static routes explicitly, so it needs one for each file. It also picks the fields other players receive, and sends `weapon`, `aim` and `readyAt` so that they see what somebody holds. A saved file replaces a download that has not finished within 3 seconds. The worker reads the whole body before it answers, so a slow file is never cut in half.

### Optional private room server

The sibling project is `../game-server/hydratation-city/` relative to the vc root. Read its `README.md` before operating it. It uses Node with built-in SQLite (the server README suggests 22.13 or newer), Colyseus and Express. For an isolated development instance with dependencies installed, use a fresh data directory and unused ports.

```sh
cd ../game-server/hydratation-city
# Run npm ci here if node_modules is missing.
DATA="$(mktemp -d)" HOST=127.0.0.1 PORT=18787 ADMIN_PORT=18788 node server.mjs
```

Open [the isolated server](http://127.0.0.1:18787/game/hydratation-city/). The usual server uses port 8787 and local administration uses 8788. The client loads `/sdk.js` and `/api/rooms` from its own origin. A static page on 8914 cannot join a separate server on 8787 by itself.

The default room capacity is ten concurrent players. Disconnected persistent identities still occupy their lots. The server pauses empty rooms and normally sends state on two of every three simulation ticks. An explicit leave releases the seat and cancels active work.

The server imports shared modules at startup. Restart the test process after simulation edits. Coordinate any restart of an occupied server and back up its world first. Keep admin tokens and server logs private. The input handler in `server.mjs` must pass messages through `roomInput` from `core.js` after checking the sequence number. It preserves the keyboard profile (`steering` 0, 1 or 2) and autopilot flag (`pilot` 1). If adding networked state, check action validation, per-recipient filtering and static file routes in `server.mjs`. The server project has a separate deployment lifecycle.

A same-tab reload tries to resume the room. The server reserves a disconnected seat for 15 seconds. The client allows 5 seconds to join and falls back to solo after 8 seconds without state updates. A closed connection can trigger fallback sooner. Use Rooms to return to multiplayer.

## Verification checklist

Run focused tests first. These use Node directly from the vc root.

```sh
for test in core districts drone room-motion; do
  node "scripts/tests/hydratation-city/$test.mjs" || break
done
```

Browser tests require Playwright and the Chrome channel. This checkout has a local Playwright installation under `_local/sumida/node_modules`. If absent, use a local installation resolvable by Node. Start the solo server first.

```sh
export NODE_PATH="$PWD/_local/sumida/node_modules${NODE_PATH:+:$NODE_PATH}"
export VC_URL=http://127.0.0.1:8914
export HC_SHOTS="$PWD/_local/hydratation-city/shots"
node scripts/tests/hydratation-city/drone-ui.mjs
node scripts/tests/hydratation-city/browser.mjs
node scripts/tests/hydratation-city/scenes.cjs nova central sixLanes bars
```

Choose additional checks in [scripts/tests/hydratation-city](../../../scripts/tests/hydratation-city/). Names below use the `.mjs` extension.

| Change | Tests |
| --- | --- |
| Districts, roads, terrain and traffic | `district`, `districts`, `roads`, `regional`, `streets`, `relief`, `facades-ui`, `bridges-ui`, `medians`, `river` |
| Player, vehicles and collisions | `expansions`, `expansions-ui`, `free-roam`, `houses`, `handling`, `contacts`, `impacts`, `hospital`, `crash-ui`, `motorcycle`, `passenger`, `passenger-ui`, `police`, `pedestrians`, `habits`, `habits-ui`, `gestures`, `gestures-ui`, `jump`, `jump-ui`, `photo`, `photo-ui`, `medic`, `medic-ui` |
| Jobs, shops and navigation | `weapons`, `weapons-ui`, `city-life`, `city-life-ui`, `barber`, `barber-ui`, `character`, `character-ui`, `dealer`, `access-map`, `electric`, `electric-ui` |
| Sound | `audio`, `engine-sound-ui` |
| Rendering and performance | `graphics`, `lighting`, `drone-ui`, `parking-ui`. Use `scenes.cjs` for posed captures with the HUD hidden. |
| Persistence and networking | `backup`, `room-motion`, `standalone`, `lan` |

`standalone.mjs` launches a temporary sibling server on 19887/19888 and simulates outages. Run `HC_SERVER=http://127.0.0.1:18787 node scripts/tests/hydratation-city/lan.mjs` against an isolated running instance for two-browser tests. Use disposable browser profiles for save, identity and purchase tests.

Before handing work back, check the browser console, the 960 × 640 desktop window and a narrow touch viewport. Verify English, Portuguese and Japanese labels and both themes for UI changes. For graphics work, inspect actual gameplay captures as well as posed scenes. Touch emulation and desktop FPS cannot establish performance on physical phones. Report the tested mode, local URL, remaining limitations and whether anything was actually deployed.
