# PULSE AI CITY — gameplay direction

## Protected PULSE shell
Preserve the landscape orientation gate, main menu artwork and navigation, menu music toggle, Telegram login, Telegram navigation and intro scene.

## Original GTA SA-inspired gameplay prototype
A first browser-based 3D gameplay slice now lives in `src/city-game.js`. It uses original procedural geometry and Three.js; it does not use Rockstar's GTA SA engine, code, models, textures, sounds or game files.

Implemented: third-person follow camera, basic character walk/run/jump animation, touch joystick, camera drag, jump/run buttons, procedural city blocks, roads, a station landmark and parked vehicles.

Graphics update (2026-12-11): added procedural CanvasTexture materials for asphalt, concrete, wall/brick surfaces and glass; added tiled surface detail, deterministic texture noise, crack/line detail, anisotropic texture filtering and ACES filmic tone mapping. These are generated original textures, not GTA SA assets.

Not implemented yet: driving/vehicle entry, NPC AI, interactions, interiors, combat, missions, save system or multiplayer.

## OpenSA
OpenSA's official project notice says the project and demo are closed. Do not rely on stale demo endpoints, unofficial mirrors, or unlicensed GTA assets.

## Testing and rollout
The gameplay code is committed only to `engine/opensa-integration`; `main` remains untouched. It has not yet been verified on the user's iPhone inside Telegram. Before calling it ready, test WebGL startup, touch controls, frame rate, memory use and orientation in Telegram iOS WebView.
