# Sun mode and Moon mode

Settings offers **Auto**, **Sun mode**, and **Moon mode**. Auto follows the system color scheme. The main menu and Run menu buttons switch between Sun and Moon. The setting uses a separate `takos-theme` device preference.

## Core theme tokens

The complete definitions, type tints, atmosphere colors, and component swatches are in [assets/theme.css](../assets/theme.css). The `--tone-*` aliases keep source swatches separate by use so the same original color can serve as a fill and an ink without forcing them to share a Moon value.

| Token | Sun | Moon |
| --- | --- | --- |
| `--theme-page` | `#FFF6E0` | `#1B1740` |
| `--theme-surface` | `#FFFFFF` | `#2A2358` |
| `--theme-alternate` | `#F4EBD3` | `#332B66` |
| `--theme-edge` | `#E0C58F` | `#120E2E` |
| `--theme-border` | `#A48458` | `#7469A9` |
| `--theme-text` | `#2B2255` | `#F3ECFF` |
| `--theme-muted` | `#6B6290` | `#B3A9D9` |
| `--theme-dark-bar` | `#2B2255` | `#0F0C26` |
| `--theme-on-dark` | `#F3ECFF` | `#F3ECFF` |
| `--theme-header` | `#1FB5B0` | `#137A86` |
| `--theme-on-header` | `#201641` | `#FFFFFF` |
| `--theme-teal` | `#0E7C86` | `#5ED6CF` |
| `--theme-gold` | `#8A5A00` | `#FFE08A` |
| `--theme-gold-fill` | `#FFF1C2` | `#4A3F1F` |
| `--theme-hp-track` | `#E8ECF1` | `#3A3470` |
| `--theme-hp-green` | `#5DCA8A` | `#5DCA8A` |
| `--theme-coral` | `#FF6B5A` | `#FF6B5A` |
| `--theme-coral-edge` | `#C2412F` | `#C2412F` |
| `--theme-on-coral` | `#261733` | `#261733` |
| `--theme-damage-red` | `#B7433C` | `#B7433C` |
| `--theme-damage-stripe` | `#F2A394` | `#F2A394` |
| `--theme-map-paper` | `#FBE9C2` | `#2E2A5E` |
| `--theme-trail` | `#AC804B` | `#8F86C9` |
| `--theme-focus` | `#65348E` | `#E6C3FF` |
| `--theme-disabled-ink` | `#625572` | `#BDB2DC` |
| `--theme-success` | `#226249` | `#9AF3BD` |
| `--theme-danger` | `#983932` | `#FFB1A9` |
| `--theme-warning` | `#785513` | `#FFE08A` |

The early `theme-color` metadata carries `#1FB5B0` and `#0F0C26` so the browser sees the correct color for its chrome before CSS or the game loads. The standalone Takos emblem defines its own invariant tokens so it works as a favicon. CSS keywords such as `transparent`, `currentColor`, and `none` retain their standard meanings.

[assets/paper.css](../assets/paper.css) applies these tokens to every screen outside the map, battle and Trailhead. New screens render inside `.paper-screen` with the shared header, so they pick up both themes without their own colors.

## Night art

| Region | Current Moon rendering | Painted night variant |
| --- | --- | --- |
| The Wilds | Stars, moon, indigo sky, and a green clearing over the existing composition | `assets/the-wilds-clearing.jpg` |
| Deep Caverns | Dark teal background, cyan crystal glow, and a lighter arena | `assets/deep-caverns.jpg` |
| Ancient Ruins | Blue-grey stone, warm torch glow, and a lighter arena | `assets/ancient-ruins.jpg` |
| Distortion Summit | Procedural purple sky and aurora | The current design uses CSS scenery |

The brightness and saturation treatment applies only to the painted battle landscape. Professor Mira, the portraits, and Pokémon and item sprites keep their existing art and rendering effects.

## Verification

Run `node scripts/check-theme.cjs` from the project root with Chrome, Chromium, or Edge installed. Set `CHROME_PATH` if the browser is installed elsewhere. The script uses the local game and a temporary test profile and writes the screenshots and `results.json` to `screenshots/theme-check/`. The checks compare paired element geometry and sprite filters at 1440×900 and 390×844 and evaluate visible text against the painted background. Co-op captures use scripted local rooms and sample data. `--quick` runs a smaller subset for iteration.
