# Hydratation City sounds — sources and license

## Voices, effects and music

Except for `piano.pack` and `pool.pack`, the `.pack` and `.ogg` files were made for this game with
[ElevenLabs](https://elevenlabs.io): the voices with text to speech, the effects
with text to sound effects and the songs with Eleven Music. No voice imitates a
real person. They are **not** CC0. Their use follows the
[ElevenLabs terms](https://elevenlabs.io/terms-of-use), so make your own instead of
taking them for another project.

`scripts/hydratation_voices/` has the script with its translations and the
original voices. The originals of the effects and songs are not in the repository,
because the terms do not allow them as loose files.
`scripts/build_hydratation_voices.py` writes the files of this folder.

`reload.pack` has the magazine going out and in, the slide and the click of an
empty weapon. Nothing was downloaded for it: the script cuts them from three effects
above (the camera, the handcuffs and a door) with `cuts` and `cut()`. `fight.pack` has
the blows of a fight and is made the same way, from the steps in the sand and the
thuds of a body that falls. The three shots of the machine gun in `guns.pack` are layers of
the rifle, the pistol, the revolver and the explosion, put together by `gunfire()`.

## Piano

`piano.pack` has 18 notes of the Steinway B of the
[Versilian Community Sample Library](https://github.com/sgossner/VCSL), released under
**CC0 1.0**: `JHPiano_NoSus_Close_<note>_vl3_rr1.wav` for E, G# and C from E1 to C7.
`scripts/build_leisure_sounds.py` shortens them to between three and eight seconds,
fades them out, levels them and writes stereo Ogg Opus at 96 kbps. The originals
(84 MB) are not in the repository.

## Pool table

`pool.pack` has 13 blows of the
[Pool And Billiards SFX Pack](https://papapleygames.itch.io/pool-and-billiards) by
Suraj Kispotta, released under **CC0 1.0**: `ball_collide_ball_1` to `5`,
`ball_collide_wall_1` to `3`, `ball_shoot_1` to `4` and `ball_dropped_in_hole`. The same
script cuts the silence before each blow, levels them and writes mono Ogg Opus.

## Engines

Every `.mp3` loop in this folder was cut from a real recording published on Freesound
under **CC0 1.0** (public domain dedication), so attribution is optional. It is
given anyway, because the people who recorded these deserve it.

| File | Vehicles in the game | Recordings (name in the build script) |
| --- | --- | --- |
| `compact.mp3` | Sedan, taxi, Vezel, Willys | [Renault 19 underhood acceleration](https://freesound.org/people/lovretta/sounds/141240/) by lovretta (`renault`) |
| `six.mp3` | SUV, Zagato, E-Type, Opala, Dawn | [BMW 320 1988](https://freesound.org/people/ninebilly/sounds/173005/) by ninebilly (`bmw`) |
| `sport.mp3` | Sport coupe, Lancer, Singer | [WRX - Exhaust sounds](https://freesound.org/people/ulose2piranha/sounds/273334/) by ulose2piranha (`wrx`), [DynoJet Scion FR-S](https://freesound.org/people/dezoris/sounds/183654/) by dezoris (`frs`) |
| `turbo.mp3` | Supra, GT-R, RX-7 | [Import car revs on Chassis Dyno with Turbo](https://freesound.org/people/editboy23/sounds/496171/) by editboy23 (`supra`) |
| `v8.mp3` | Mustang, Boss 429, Maverick, Deluxe, Bentayga, Cayenne, Atlantic, 507 | [Starting and revving a 74 Corvette](https://freesound.org/people/DigPro120/sounds/432638/) by DigPro120 (`corvette`), [mustang 10](https://freesound.org/people/VacekH/sounds/205503/) (`gt500b`) and [mustang 8](https://freesound.org/people/VacekH/sounds/205509/) (`gt500c`) by VacekH |
| `ferrari.mp3` | Ferrari, Ford GT | [Ferrari 360 Spider - engine sound](https://freesound.org/people/PritzProductions/sounds/241083/) by PritzProductions (`ferrari`) |
| `lambo.mp3` | Lamborghini | [Lambo idle and rev](https://freesound.org/people/cheesepuff/sounds/112075/) by cheesepuff (`lambo`) |
| `beetle.mp3` | Beetles | ['74 VW bug](https://freesound.org/s/331707/) (`fusca`), [Porsche 912 engine sound](https://freesound.org/people/vukongs/sounds/808983/) by vukongs (`porsche`) |
| `diesel.mp3` | Hilux, ambulance | [Diesel Start-Idle-Revs](https://freesound.org/people/DAVESTALKER/sounds/443319/) by DAVESTALKER (`f350`) |
| `truck.mp3` | Trucks and buses | [Ford LTL 9000, engine start and idle](https://freesound.org/people/YellowJacketStudios/sounds/435656/) by YellowJacketStudios (`ltl`), [Truck working up a hill](https://freesound.org/s/637914/) (`hill`) |
| `moto.mp3` | Motorcycles | [Motorbike Hornet 600 onboard](https://freesound.org/people/martian/sounds/181161/) by martian (`hornet`) |

License text: <https://creativecommons.org/publicdomain/zero/1.0/>

## What was changed

`scripts/build_engine_sounds.py` cuts two to five loops per engine at different
speeds. It follows the engine note through the recording, stretches a short
piece until the note is constant and closes it into a loop of whole engine
cycles. Pieces taken while the engine speeds up keep their average cycle, and
the rest of the sound is put back in random order so the loop has no beat. The
files are mono MP3 at 96 kbps, 0.6 MB in all. The names are those of the
recordings and do not imply that a car maker endorses the game.
