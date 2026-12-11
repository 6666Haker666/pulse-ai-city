# PULSE AI CITY — game engine migration

## Protected PULSE shell

Preserve:
- device-orientation gate and landscape-only flow;
- main menu, artwork, hotspot positions and navigation;
- menu music and its on/off toggle;
- Telegram login and Telegram navigation.

The legacy Three.js gameplay prototype, its custom character model, and the character creator have been removed from `engine/opensa-integration`.

## OpenSA: closed, not a deployment target

The official notice at https://opensa.cc/ says OpenSA ran from 4 June 2026 to 25 August 2026 and that its source and demo are no longer available. Do not rely on stale demo endpoints, unofficial mirrors, or unlicensed GTA assets. A surviving third-party source snapshot does not constitute a maintained official runtime.

## Replacement direction

Evaluate Babylon.js as a maintained browser-native engine for an original PULSE world. This is not the GTA San Andreas engine and will not load proprietary GTA assets. Build a minimal isolated WebGL scene first, then verify Telegram iOS WebView startup, touch controls, camera, memory and frame rate.

## Safety / rollback

- `main` remains untouched.
- No Rockstar game files or unlicensed mod packs are to be added.
- Do not claim a playable world until it is deployed and tested inside Telegram on the user's iPhone.
