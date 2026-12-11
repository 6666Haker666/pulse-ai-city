# PULSE AI CITY — game engine migration

## Protected PULSE shell

Keep these existing screens and behaviors unchanged while evaluating the engine:
- device-orientation gate and landscape-only flow;
- main menu, artwork, hotspot positions and navigation;
- menu music and its on/off toggle;
- Telegram login and menu navigation. The old custom character creator has been removed.

The engine migration target is only the gameplay runtime behind `#city-game`. The old Three.js scene and its custom character model are removed on this branch.

## Selected candidate: OpenSA

Repository: https://github.com/Avatarchik/opensa

OpenSA is a from-scratch browser engine compatible with RenderWare assets. It uses TypeScript, Three.js and Rapier physics. It is not Rockstar's original source code and does not include GTA San Andreas game files.

## Important compatibility findings

- OpenSA's `original` game option requires a user-selected local PC game folder.
- Upstream documentation identifies the local folder picker as Chromium-only. Therefore we cannot assume this path works in Telegram on iPhone.
- OpenSA has a fetch-based Gostown Paradise community-mod demo, but it is marked `devOnly` and removed from production builds. We must not bypass that restriction or republish its assets without permission.
- OpenSA's source is AGPL-3.0. A modified network-service deployment must comply with the license's source-offer requirements.
- No Rockstar game files or third-party mod assets are included in this repository.

## Migration plan

1. Build-check upstream OpenSA in GitHub Actions on the isolated `engine/opensa-integration` branch.
2. Identify a legally hostable fetch-based game/content pack compatible with OpenSA.
3. Build a separate HTTPS test deployment for Telegram while keeping the PULSE shell intact.
4. Test the actual iPhone Telegram WebView: startup, touch, camera, movement, collisions, vehicles, memory and frame rate.
5. The old Three.js gameplay runtime has been removed from this branch. Mount OpenSA after the new runtime passes those tests.

See `ENGINE_OPENSA_STATUS.md` for current findings and blockers.

## Safety / rollback

- `main` remains untouched.
- The previous Three.js prototype remains only in Git history / its separate prototype branch; it is no longer part of this branch.
- Do not claim the new engine is playable until it has been tested inside Telegram on the user's iPhone.
