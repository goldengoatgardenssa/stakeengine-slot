# LE GOATY: art set v5

This is original IP. It works in the comic-heist genre but copies no Le Bandit assets, layouts, characters or logo.

**Style:**
- Bold comic-book cartoon.
- Chunky, uniform ink lines: a 3-5 px PIL outline is added to every cutout.
- Flat cel shading with one shadow tone and crisp highlights.
- Palette: navy, teal, gold, cherry, cream and mint.
- All lettering is rendered in PIL using Luckiest Guy (OFL). No text comes from the image generator.

## Layout
- **character/:** Eight on-model poses: model_front, idle, sneak, jump, wink, shock, toss and hero. Each is a transparent PNG about 1488 px tall. There is also a composite, goaty_character_sheet.png.
- **symbols/:** 16 symbols at 512 px.
  - W, S, C1-C3, M, K, H1-H5, L1-L4.
  - Each has glow and highlight layers in symbols/layers/.
  - golden_square_L1-L3 are the sticky-cell overlays.
  - Mapping, coin value-plate rect and multiplier circle are in symbol-map.json.
- **background/landscape and background/portrait:**
  - Parallax layers: sky, mountains, town_far, town_near and foreground.
  - bg_base_flat, the composited layers.
  - bg_base_painted, a single painted alternative.
  - bg_bonus_vault, the night-vault bonus.
  - bg_super_bonus, the bright super bonus.
- **frame/:** frame_5x3 and frame_6x5 PNGs. Each has a .json with the window rectangle and the cell size.
- **logo/:** The lockup with and without glow, plus a separate glow layer and 800 and 400 px versions.
- **ui/:**
  - buttons/: every button in idle, hover, pressed and disabled states.
  - bonus_buy/: NORMAL, SUPER and EPIC cards.
  - win/: NICE, BIG, MEGA, EPIC and LEGENDARY banners, sunbursts, and versions with the burst behind.
  - panels/: fs_intro, fs_outro, bonus_pause, collect_total, value_plate and pill_blank.
  - particles/: the effect sprites.
- **launch/:** A 3x4 tile with no text, a 16x9 cover with the logo, and a 3x1 banner.
- **Mocks and sheets:** mock-composite.png, mock-bonus.png, mock-bigwin.png and contact-sheet.png.
- **_src/:** Raw generator outputs, including the rejected versions.
- **_tools/:** The rebuild scripts: chars, symbols, bg, frame, logo, ui, panels, launch, mock, sheet and manifest.

Numbers are drawn in code. Coin values go in each coin's `value_plate`; multiplier text goes in M's `value_circle`. See mock.py for a reference renderer.
