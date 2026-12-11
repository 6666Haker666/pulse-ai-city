# PULSE AI CITY — engine test status

Date: 2026-12-11

## OpenSA result

OpenSA is not a viable current deployment target. Its official website notice says the project and demo ended on 25 August 2026 and that the source and demo are no longer available: https://opensa.cc/.

A surviving third-party repository or archived source snapshot is not proof of an official, maintained, or playable service. The Gostown Paradise demo must not be treated as a currently available or redistributable game pack.

The previous GitHub Actions build only compiled a source snapshot. It did not integrate a game world, host the game, or prove iPhone Telegram compatibility. The workflow has been removed to avoid implying otherwise.

## Current branch

- Old Three.js gameplay prototype removed.
- Old custom 3D character and character creator removed.
- PULSE menu, music, Telegram login and orientation flow preserved.
- Gameplay screen now displays an honest engine-selection notice.
- Main branch untouched.

## Proposed next step

Evaluate a maintained browser-native engine such as Babylon.js for an original PULSE world. This is a replacement direction, not a GTA SA clone. Use original/licensed assets only and test WebGL, touch, camera, performance and memory inside Telegram on the target iPhone before adding world content.
