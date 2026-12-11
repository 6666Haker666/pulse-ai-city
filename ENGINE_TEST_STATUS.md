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

A first integration step is committed on this branch:

- `src/open-world-assets.js` loads Kenney KayKit building and vehicle models as GLB.
- The model files are from the public DobriySok/liberty-state sample repository. Its asset notes identify the Kenney models as CC0 1.0. Only model assets are used; its gameplay code is not copied.
- Up to eight imported building models replace the corresponding procedural building groups when they load.
- Five parked vehicles are added as static models.
- If remote models fail to load, the current procedural buildings remain visible.
- `ASSET_CREDITS.md` records the source and asset license.

Source asset repository: https://github.com/DobriySok/liberty-state
The repository is archived; the current prototype loads its model files from raw.githubusercontent.com. This is a prototype dependency, not yet a permanent vendored asset pipeline.

## PULSE elements intentionally preserved

- `#orientation` screen and its copy.
- Main menu, menu navigation, music toggle and existing music file.
- Character creator and its current models.
- Existing Three.js movement, camera and touch controls.
- The published `main` branch has not been changed.

## Not yet implemented or verified

- This is not the original GTA San Andreas engine and does not contain Rockstar game data.
- Parked cars are visual models only: no entering, driving, traffic AI or vehicle physics yet.
- Imported building and vehicle assets have not yet been tested in iPhone Safari or Telegram's iOS WebView.
- Remote asset CORS, load time, memory use and frame rate on iPhone still need runtime testing.
- No production merge or deployment has been made.

## Next steps

1. Open a preview of this branch and verify the imported models load in a desktop browser.
2. Test the same build inside the Telegram Mini App on iPhone.
3. If stable, move the CC0 model files into PULSE's own asset pipeline and implement drivable vehicles and pedestrian NPCs.
4. Keep the authentic GTA SA runtime as a separate option only if licensing and legitimate game-data access are resolved.
