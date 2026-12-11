# PULSE AI CITY — OpenSA integration status

Date: 2026-12-11

## Selected engine

OpenSA: https://github.com/Avatarchik/opensa

This is a from-scratch browser engine compatible with RenderWare assets. It is not Rockstar's original source code and it does not include GTA San Andreas game files.

## What has been verified

- The upstream repository is an Nx/npm-workspaces TypeScript + Three.js project with Rapier physics.
- Its browser app lives in `apps/web`; the engine packages live under `packages/`.
- The production build command is `npm run build:prod`.
- Its `original` San Andreas option uses a local folder picker and requires a legitimate PC game installation. The upstream documentation says this loader is Chromium-only.
- The upstream project includes a separate fetch-based Gostown Paradise community-mod demo, but marks it `devOnly`; production builds remove dev-only games. Do not bypass this safeguard or republish mod archives without permission.
- The upstream README identifies the source license as AGPL-3.0 and says modified network-service versions must offer users the corresponding source.
- The upstream project explicitly does not distribute Rockstar game assets.

## iPhone / Telegram blocker

The original-game path depends on selecting a local game folder. The upstream documentation identifies that flow as Chromium-only, so it is not an acceptable iPhone Telegram launch path as-is.

The browser engine itself is a promising target for Telegram WebView, but actual iOS WebView compatibility, touch controls, memory use, asset caching, and performance have not yet been tested. A successful desktop build is not proof of iPhone gameplay.

## Work started on this branch

- Keep the existing PULSE orientation screen, menu, login flow, and music untouched. The legacy character creator is removed.
- Build-check the upstream OpenSA browser app in GitHub Actions without copying proprietary game data.
- The legacy Three.js gameplay runtime and custom character creator have now been removed from this branch. The gameplay screen is an integration placeholder until a legal fetch-based game/content pack is available.
- Do not merge this branch into `main` until the user tests the actual Telegram build.

## Next technical gates

1. Confirm the upstream production build completes in CI.
2. Identify a fetch-based content pack whose author permits hosting and use in this project; do not assume the Gostown dev demo can be redistributed.
3. Create a PULSE-hosted test deployment that preserves the Telegram shell and serves engine assets over HTTPS.
4. Test on the user's iPhone inside Telegram: launch, loading, movement, camera, touch controls, collisions, vehicle handling, memory and frame rate.
5. After those checks pass, mount OpenSA into the existing PULSE shell and verify it on-device.

## License boundary

OpenSA's AGPL-3.0 covers OpenSA source code, not Rockstar assets or third-party mods. If PULSE runs a modified OpenSA build as a network service, review and satisfy the AGPL source-offer requirements. Every map, model, texture, sound, and mod pack must have its own redistribution/use permission.
