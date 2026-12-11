# PULSE AI CITY — engine migration status

Date: 2026-12-11

## OpenSA decision: blocked / not proceeding

The official OpenSA project notice at https://opensa.cc/ states that the project ran from 4 June 2026 to 25 August 2026 and that its source and public demo are no longer available.

The Gostown Paradise entry seen in a surviving third-party repository is not a currently available official demo or a permission to redistribute its content. Do not build a PULSE deployment around a stale demo URL, third-party mirror, or repackaged GTA assets.

The previous CI workflow only built a surviving OpenSA source tree. That was not a PULSE integration, did not provide a playable game world, and did not verify Telegram iOS compatibility. It has been removed.

## Current PULSE branch state

- Branch: `engine/opensa-integration`.
- The old Three.js gameplay prototype has been removed from this branch.
- The previous custom 3D character and character creator have been removed.
- PULSE orientation screen, menu, Telegram login, music toggle, and intro remain.
- The gameplay screen now reports that a new engine is required; it does not pretend that OpenSA is loading.
- `main` remains untouched.

## Recommended replacement direction

Build an original browser-native game runtime using a maintained general-purpose engine (evaluate Babylon.js first), with original/licensed assets only. This is not a GTA San Andreas engine clone and will not load proprietary GTA assets. It can be designed for Telegram WebView, mobile touch controls, custom Dagestan-inspired map, vehicles, and AI NPC systems.

## Next gates

1. Confirm the user accepts a new original browser engine instead of OpenSA.
2. Build an isolated mobile WebGL test scene without a custom player model initially.
3. Verify load, camera, touch input, memory and frame rate inside Telegram on iPhone.
4. Add licensed map/building/vehicle/character assets after the runtime passes.
5. Keep `main` unchanged until the user tests and approves the result.

## Legal boundary

Do not use Rockstar game files, unlicensed GTA mods, unofficial repacks, or third-party mirrors. Any asset pack must have explicit terms allowing the intended use and hosting.
