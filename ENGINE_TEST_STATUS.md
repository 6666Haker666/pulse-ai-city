# PULSE AI CITY — engine migration status

Date: 2026-12-11

## OpenSA browser build

Candidate: https://github.com/Avatarchik/opensa

- OpenSA source was checked out in GitHub Actions and its browser application build completed successfully.
- Workflow run: https://github.com/6666Haker666/pulse-ai-city/actions/runs/48810373358
- Build artifact: `opensa-browser-build` (temporary GitHub Actions artifact; expires 2026-12-18).
- This confirms that the upstream browser app can be compiled in CI. It does NOT yet mean that it is integrated into PULSE or playable in Telegram.

## Important runtime constraints discovered

- OpenSA's standard production catalogue removes its dev-only downloadable game entry. The original GTA entry uses a local folder picker.
- The upstream getting-started guide explicitly requires the user to provide game files from a legitimate GTA: San Andreas v1.0 installation. Its build repacks those files into static archives.
- The original/local loader relies on a browser directory picker. This is not a suitable default for an iPhone Telegram WebView.
- The upstream app expects its own React/Vite shell and game asset manifest. Simply embedding its compiled page or copying its JavaScript into the existing PULSE scene will not provide a playable world.
- OpenSA is AGPL-3.0. If PULSE operates a modified network version, source-code obligations must be respected.
- Rockstar game assets and third-party mod assets are not covered by OpenSA's license. Their distribution/use rights must be checked separately.

## PULSE integration decision

Keep this work isolated on `engine/opensa-integration`. Do not modify `main`. The old Three.js scene and custom character creator have been removed from this branch. Do not claim a playable OpenSA integration until the engine actually loads a compatible game manifest and renders a world in Telegram's iOS WebView.

Preserve the existing PULSE orientation screen, menu, music toggle, and Telegram navigation. The intended integration is to mount the OpenSA game surface after the existing PULSE entry flow, not to replace the PULSE shell. Until then, the gameplay screen displays an honest integration notice rather than the retired prototype.

## Remaining work

1. Identify a legally distributable OpenSA-compatible total-conversion/demo asset set, or prepare a custom original asset pack. Do not fetch or publish pirated GTA files.
2. Build the matching OpenSA game archives and manifest for that asset set.
3. Host the OpenSA app and game archives under HTTPS with correct base paths and caching.
4. Connect the OpenSA game surface to the PULSE Telegram Mini App while retaining PULSE screens.
5. Test actual loading, controls, memory use, and frame rate inside Telegram on iPhone.
6. Only after a successful test, consider retiring the old Three.js scene on this branch. Keep `main` unchanged until explicit approval.

## Existing prototype branch

The earlier `engine/sa-engine-migration` branch is still a separate prototype using imported GLB buildings/vehicles and procedural NPCs. It is not OpenSA and must not be presented as the new engine.
