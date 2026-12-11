# PULSE AI CITY — GTA SA engine migration

## Protected front end

The following existing screens and behavior are intentionally preserved:
- device-orientation gate (`#orientation`) and its landscape-only flow;
- main menu (`#main-menu`), its background artwork, hotspot positions, navigation, and menu music;
- the menu music toggle and current audio asset.

Do not rewrite or restyle these screens as part of the engine migration.

## Migration boundary

The current Three.js city runtime is loaded after the existing login/character flow and is isolated in `src/city-game.js`. The migration target is the runtime behind the existing `#city-game` screen. Keep the current menu and entry flow as the shell; replace the gameplay runtime only after the new runtime passes a separate browser test.

## Candidate runtime

Candidate: https://github.com/ghosty2004/sa-engine

The upstream project describes a Rust reimplementation of GTA San Andreas 1.0 US with a browser WebAssembly backend (WebGPU/WebGL2). It does not include GTA game assets and expects a compatible game-data directory. The repository currently has no published release and no detected license file. Do not copy upstream source into this project or distribute its code/assets until its license and redistribution terms are clarified.

## Required proof before switching gameplay

1. Build the upstream browser target and verify its actual output files and runtime startup.
2. Test the runtime in iOS Safari and Telegram iOS WebView, including WebGL2 fallback, memory use, touch input, audio, and fullscreen behavior.
3. Verify how the runtime receives game data in a hosted Mini App. Do not assume it can read a desktop/local GTA installation from Telegram.
4. Use only game data and mods the project owner is legally entitled to use, and verify each mod's license and format compatibility.
5. Test a small content sample first (one pedestrian, one vehicle, one map area); do not bulk-import mods before confirming compatibility.

## Acceptance criteria

- Orientation screen and main menu remain visually and functionally unchanged.
- The player can enter the game from the existing menu flow.
- Gameplay runs on iPhone in the Telegram Mini App, not just desktop browsers.
- Character movement, camera, jump, vehicle entry/exit, collisions, and audio are tested rather than assumed.
- Existing Three.js runtime remains available on `main` until the replacement is proven.
