# Self-hosting audit: browser San Andreas runtime

Date: 2026-12-11

## Goal

Move PULSE AI CITY away from launching the game at `sir-teo.github.io`. Preserve the existing PULSE orientation screen, menu, music, Telegram authentication and navigation. The game runtime should eventually load from infrastructure controlled by PULSE and open in the Telegram iOS WebView.

## What was verified

- The playable reference is `https://sir-teo.github.io/web-gta/?touch=1`; the user confirmed that touch movement, camera and vehicle driving work on iPhone.
- Upstream repository: `https://github.com/Sir-Teo/web-gta`, default branch `main`.
- The project is a Vite + TypeScript browser application using Three.js and Rapier 3D physics.
- Upstream build scripts include `npm run build` and `npm run test:production`.
- The Vite configuration emits a static site, bundles the Rapier WASM module, and generates a service worker for the game shell. It supports a configurable base path via `BASE_PATH`.
- The game uses a large native GTA content set (world, models, vehicles, animations, sounds and other data). Its asset-provenance documentation explicitly says that public availability/parsing does not establish redistribution rights.
- The upstream repository currently declares `private: true` in package.json and no repository license was identified during this audit.

## Important boundary

This branch intentionally does **not** copy upstream source code or GTA game data. A public GitHub Pages deployment would make the copied files publicly downloadable. Before importing or mirroring upstream code, obtain permission or a license from its author. GTA game data must be supplied through a lawful, non-public content workflow; it must not be committed to this public repository.

## Migration sequence

1. Keep the current working external launch available as a fallback; do not break the PULSE menu or Telegram login.
2. Resolve permission to self-host/modify the upstream runtime. Confirm separately what the author permits for code and what data the user must supply.
3. Once permission is confirmed, create a reproducible build pipeline and host the generated runtime on PULSE-controlled hosting. Do not put proprietary GTA data in the public Git repository or public build artifacts.
4. Configure the runtime base path, WASM MIME type, range requests if required, and service-worker scope. Verify iOS Safari and Telegram WebView.
5. Integrate the local runtime behind the existing PULSE launch flow only after the standalone build passes mobile tests. Keep an external fallback until local launch is verified.
6. Only after the local runtime is stable, begin replacing the map and game content with the PULSE/Dagestan world.

## Current state

- PULSE main branch remains unchanged by this audit.
- This is an audit branch only; no engine has been transferred yet.
- The next blocking item for a faithful self-hosted copy is upstream permission. The technical build/deployment work can proceed after that is resolved.
