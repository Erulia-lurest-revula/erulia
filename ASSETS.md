# Asset credits & licenses

Every visual and audio asset the town uses, by group. All art is referenced
exclusively through `lib/command-center/tileset-manifest.ts` (tiles/props) and
`components/town/game/characters.ts` (character sheets) — swapping any group
for pack art means flipping manifest entries to file sources and updating this
table; no scene code changes.

| Group | Source | License |
| --- | --- | --- |
| Ground tiles (grass, path) | Procedural — `components/town/game/textures.ts` | Original to this project |
| Buildings (roof/wall/door/sign) | Procedural — `textures.ts` | Original to this project |
| Interior tiles + furniture (floor, walls, desk, terminal, table, chair, bookshelf, bed, rug, papers) | Procedural — `textures.ts` | Original to this project |
| Props (tree, fountain, notice board, mailbox, flowers, banner) | Procedural — `textures.ts` | Original to this project |
| FX (bubbles, sparkle, dust, firefly, leaf, window glow, interact ring, quest guide arrow) | Procedural — `textures.ts` | Original to this project |
| Vehicles (golf cart, segway) | Procedural — `textures.ts` | Original to this project |
| Character sprite sheets (player + 10 agents, 48×72, 4-dir walk + poses) | Generated at boot — `characters.ts`, colors from `lib/command-center/identity.ts` | Original to this project |
| Dialogue portraits (64px, per roster slot) | Generated — `components/town/portraits.ts` | Original to this project |
| Audio (step, door, dialogue blip, chime) | Procedural WebAudio oscillators — `components/town/audio.ts`; no files | Original to this project |
| Fonts | System stacks only (`--disp`/`--body`/`--mono` in `app/globals.css`); no webfont files committed | n/a |

**License summary:** no third-party assets are currently committed. Everything
above is generated code original to this repository — usable, modifiable, and
redistributable without attribution obligations.

**If/when external art lands** (CC0 pack or a commissioned/Higgsfield-generated
set), add one row per group with: pack name, source URL, exact license (CC0 /
CC-BY + attribution line), and the manifest keys it replaces.
