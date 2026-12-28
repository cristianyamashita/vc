# Hydratation City models — sources and license

## Characters

`people.glb` holds both bodies, every hairstyle and garment, and the walking
motion used by players, residents, crews and drivers. Everything in it comes
from two packs published under **CC0 1.0** (public domain dedication), so
attribution is optional. It is given anyway.

| Source | Author | Used for |
| --- | --- | --- |
| [Universal Base Characters, Standard](https://quaternius.itch.io/universal-base-characters) | Quaternius | Two bodies with skeleton, skin, eyes, eyebrows, beard and five hairstyles |
| [Universal Animation Library, Standard](https://quaternius.itch.io/universal-animation-library) | Quaternius | Seven loops: idle, talking, two walks, jog, sprint and dance. |

License text: <https://creativecommons.org/publicdomain/zero/1.0/>

### What was changed

- The bodies are slimmer than the originals, with fewer triangles and a
  22-bone skeleton. Only the skin that clothes leave uncovered is exported, and
  the rest is masked out of the texture.
- The packs contain no everyday clothes. Shirts, jackets, trousers, skirts,
  dresses, vests and hats were cut from the surface of the same bodies by the build script, so
  they bend with them.
- The barber's twenty styles, twelve for each body, extend the five hairstyles
  in the pack. The others were shaped from the same meshes and hair textures or
  grown on the scalp.
- The motion was transferred to the new proportions. Poses such as skating,
  riding, driving and falling still come from the game and use inverse
  kinematics.
- Hands that hold a weapon are closed around that weapon by a contact search, one
  pair for each weapon and body.
- Swim trunks, a bikini and a one-piece were cut from the same bodies. The
  underwear painted on the original skin was replaced by the skin tone around
  it, because only skin outside the clothes is exported.
- Shoes, backpacks, glasses, helmets and badges are drawn by the game.

### Rebuilding

Download both packs from the links above. Extract the glTF files and textures
of the first one into `<folder>/base` and `UAL1_Standard.glb` into
`<folder>/anim`, all without subfolders. In the packs of 2026 the files are:

- bodies: `Base Characters/Godot - UE`
- hair: `Hairstyles/Origin at 0/glTF (Godot)`
- textures: `Base Characters/Textures`, and then the normal maps of
  `Base Characters/Textures/Normals Unity - Godot` over them

With Blender, numpy and Pillow installed, run this from the
repository root:

```sh
python3 scripts/build_hydratation_people.py <folder>
```

Then regenerate the desktop manifest with
`python3 -B scripts/build_offline_manifest.py`.

## Weapons

`weapons.glb` holds the five weapons. Every source is published under
**CC0 1.0**.

| Source | Author | Used for |
| --- | --- | --- |
| [Service Pistol](https://polyhaven.com/a/service_pistol) | Poly Haven | Pistol |
| [Detective Special Revolver](https://opengameart.org/content/detective-special-revolver) | LonesomeDucky | Revolver |
| [AKM](https://opengameart.org/content/akm) | LonesomeDucky | Machine gun |
| [Bolt Action Rifle 7.62](https://polyhaven.com/a/bolt_action_rifle_7_62) | Poly Haven | Sniper rifle and scope |
| [Low Poly RPG7](https://opengameart.org/content/low-poly-rpg7) | Lucian Pavel | Launcher and rocket |

The build script joins the parts of each weapon, turns it to face +X with the
origin in the grip, scales it to fit the hands and adds a simpler version for
people far away. Color and normal maps are at most 1024 pixels high.

To rebuild, download the glTF version of the Poly Haven models with 1k textures
and the files from OpenGameArt. Place them in `<folder>` as described at the top
of the script, and run this from the repository root:

```sh
python3 scripts/build_hydratation_weapons.py <folder>
```

If a shape changed, solve the hands again with
`python3 scripts/build_hydratation_grips.py <characters folder>` (needs scipy)
and rebuild `people.glb`.
