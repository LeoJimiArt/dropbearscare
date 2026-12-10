# Nano Banana Asset Expansion Guide

DROP BEAR SCARE 2.0 is architected with pluggable mode controllers (`js/modes/`) and automatic drop-in asset detection (`js/assets.js`). Drop newly generated Nano Banana PNGs into `assets/` or `assets/bushrun/` and refresh `index.html` — **no code edits required**!

---

## 1. Vertical Modes (`CLASSIC` & `OUTBACK OVERDRIVE`) — `assets/`

| Filename | Replaces / Enhances | Recommended Size / Style |
| --- | --- | --- |
| `assets/bg_dusk.png` | Stage 2 (**Outback Dusk**, score 35+) | 5:6 portrait (`1000x1200`), matching `code bgv3.jpg` & left warning sign |
| `assets/bg_night.png` | Stage 3 (**Moonlit Bush**, score 80+) | 5:6 portrait (`1000x1200`), matching `code bgv3.jpg` & left warning sign |
| `assets/bg_bloodmoon.png` | Stage 4 (**Blood Moon Canopy**, score 140+) | 5:6 portrait (`1000x1200`), matching `code bgv3.jpg` & left warning sign |
| `assets/dropbear_swoop.png` | 2nd frame alternating with `dropbearv4.png` | 1:2 portrait (`150x300`), transparent PNG |
| `assets/dropbear_alpha.png` | Enraged **Alpha Drop Bear** | 1:2 portrait (`150x300`), transparent PNG |
| `assets/pickup_shield.png` | **Vegemite Shield** jar pickup | 1:1 square (`96x96`), transparent PNG |
| `assets/player_left2.png` | Smooth 2nd stride frame for `playerL low.png` | 3:5 portrait (`150x250`), transparent PNG |
| `assets/player_right2.png` | Smooth 2nd stride frame for `playerR low.png` | 3:5 portrait (`150x250`), transparent PNG |
| `assets/player_up2.png` | Smooth 2nd summon frame for `playerUp.png` | 3:5 portrait (`150x250`), transparent PNG |

---

## 2. Side-Scroller Mode (`BUSH RUN`) — `assets/bushrun/`

### Character & Hazard Sprites (Pixel-art PNGs already included — overwrite anytime with Nano Banana!)

| Filename | Role in Bush Run |
| --- | --- |
| `assets/bushrun/runner_1.png` .. `runner_4.png` | 4-frame side-profile run cycle (facing right) |
| `assets/bushrun/runner_jump.png` | Primary jump pose (facing right) |
| `assets/bushrun/runner_doublejump.png` | Mid-air Green-Hat Double-Jump pose |
| `assets/bushrun/runner_duck.png` | Low bush slide / duck pose |
| `assets/bushrun/bear_fly_1.png`, `bear_fly_2.png` | 2-frame side-view lunging aerial Drop Bear (facing left) |
| `assets/bushrun/obstacle_log.png` | Fallen mossy eucalyptus log |
| `assets/bushrun/obstacle_sign.png` | Tall orange Drop Bear warning sign hurdle |
| `assets/bushrun/obstacle_boulder.png` | Bouncing bushland boulder |
| `assets/bushrun/coin_gum.png` | Golden eucalyptus Gum Coin collectible |

### Multi-Layer Parallax Backgrounds (Drop-in Slots!)

`BushRunMode` composites **5 independent parallax layers** and checks for **per-biome** layers first (`_<stage>` = `daylight`, `dusk`, `night`, `bloodmoon`), then generic layers, then procedural pixel art:

| Parallax Layer | Scroll Speed | Per-Stage Filenames (`assets/bushrun/`) | Generic Fallback |
| --- | --- | --- | --- |
| **1. Sky** | `0.04×` | `bg_sky_daylight.png`, `bg_sky_dusk.png`, `bg_sky_night.png`, `bg_sky_bloodmoon.png` | Procedural sky + sun/moon/stars |
| **2. Far Ridges** | `0.14×` | `bg_far_daylight.png`, `bg_far_dusk.png`, `bg_far_night.png`, `bg_far_bloodmoon.png` | `bg_far.png` |
| **3. Mid Forest** | `0.34×` | `bg_mid_daylight.png`, `bg_mid_dusk.png`, `bg_mid_night.png`, `bg_mid_bloodmoon.png` | `bg_mid.png` |
| **4. Near Trunks** | `0.66×` | `bg_near_daylight.png`, `bg_near_dusk.png`, `bg_near_night.png`, `bg_near_bloodmoon.png` | `bg_near.png` |
| **5. Ground Track** | `1.00×` | `ground_tile.png` (`64x64` seamless tile) | Procedural bush trail + grass |

> **Tip for Nano Banana Parallax Generation**: Request **horizontally seamless/tileable** `576×420` (transparent PNG for Mid & Near layers, opaque for Sky) in the same chunky pixel-art style as `code bgv3.jpg`!
