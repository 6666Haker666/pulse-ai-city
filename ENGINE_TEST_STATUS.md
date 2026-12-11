# PULSE AI CITY — runtime and asset integration status

Date: 2026-12-11

## Route A: authentic GTA San Andreas runtime

Candidate checked: https://github.com/ghosty2004/sa-engine

- Browser target is a Rust/WASM runtime using Web Worker, OffscreenCanvas and WebGPU/WebGL2.
- It requires the user's own GTA San Andreas PC 1.0 US data folder and checks for `models/gta3.img`.
- The project does not ship game assets, has no published releases, and currently has no declared license.
- Its development server binds only to loopback; the browser package must be built separately.
- iPhone Safari / Telegram WebView compatibility and the Mini App file-picker workflow are not verified.

**Decision:** do not vendor or deploy this engine until its owner clarifies licensing and the data-loading path is verified. Do not publish original GTA game files.

## Route B: original browser open-world using free assets

Implemented on branch `engine/sa-engine-migration`:

- `src/open-world-assets.js` loads Kenney KayKit building and vehicle models as GLB.
- The model files are from the public DobriySok/liberty-state sample repository. Asset notes identify the Kenney models as CC0 1.0. Only model assets are used; gameplay code is not copied.
- Up to eight imported building models replace corresponding procedural building groups when they load.
- Five parked vehicles are added as static GLB models.
- Players can enter and exit nearby parked cars using the on-screen vehicle button or keyboard E.
- Basic driving is implemented with acceleration, braking/reverse and steering via touch joystick/buttons or keyboard.
- Ten procedural pedestrian NPCs roam around their spawn areas and animate their legs.
- The minimap includes NPC and vehicle markers.
- If remote building models fail to load, procedural buildings remain visible.
- `ASSET_CREDITS.md` records the source and asset license.

Source asset repository: https://github.com/DobriySok/liberty-state
The repository is archived; this prototype currently loads model files from raw.githubusercontent.com. This is a prototype dependency, not yet a permanent vendored asset pipeline.

## PULSE elements intentionally preserved

- `#orientation` screen and its copy.
- Main menu, menu navigation, music toggle and existing music file.
- Character creator and its current models.
- Existing Three.js movement, camera and touch controls.
- Changes are isolated on `engine/sa-engine-migration` until the user-approved deployment.

## Not yet implemented or verified

- This is not the original GTA San Andreas engine and does not contain Rockstar game data.
- No moving traffic, advanced vehicle physics, collision/damage simulation or vehicle wheel animation.
- NPCs do not yet have dialogue, AI voice, schedules or pathfinding.
- No persistent saves for player/world progress.
- Imported assets have passed URL availability checks, but have not yet been tested inside Telegram's iOS WebView on the user's iPhone.
- Remote asset CORS, load time, memory use and frame rate on iPhone still need runtime testing.
- GitHub Actions currently checks JavaScript syntax and remote model URL availability; this is not a full gameplay test.

## Next steps

1. Deploy the current prototype to the existing GitHub Pages URL so it can be tested inside Telegram.
2. Test the same build inside the Telegram Mini App on iPhone.
3. If stable, move the CC0 model files into PULSE's own asset pipeline and improve vehicle/NPC systems.
4. Keep the authentic GTA SA runtime as a separate option only if licensing and legitimate game-data access are resolved.
