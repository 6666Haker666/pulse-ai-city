# PULSE AI for iPhone

This branch adds an iOS wrapper around the existing PULSE AI web application.

## Interface preservation

The app copies the existing `index.html`, `local-core.html`, `knowledge.js`, manifest, icon, and service worker into Capacitor's generated web bundle. The existing chat UI and local Qwen/WebLLM code are not redesigned or rewritten.

## Build the IPA

1. Open the repository on GitHub and select the `ios-app-wrapper` branch.
2. Open **Actions** → **Build PULSE AI iOS IPA**.
3. Choose **Run workflow**.
4. When the workflow finishes, download the **PULSE-AI-unsigned-IPA** artifact and extract the IPA file from the downloaded ZIP.

The build runs on a GitHub-hosted macOS runner because iOS packaging requires Xcode. The Windows laptop can still edit the project and start the cloud build.

## Sign and install with 3uTools

1. Connect the target iPhone to the Windows laptop by USB.
2. In 3uTools, open **Toolbox** → **IPA Signature**.
3. Add the unsigned `PULSE-AI-unsigned.ipa`.
4. Sign it using the owner's Apple ID and the connected iPhone's UDID.
5. Install the newly signed IPA and trust the developer profile in iPhone Settings if iOS asks.

A free Apple ID signature normally lasts 7 days. The IPA must be signed and installed again after it expires. Never commit an Apple ID password, signing certificate, or private key to this repository.

## Important test

The chat uses the existing Qwen2.5 0.5B WebLLM model through WebGPU. The iOS app must be tested on the actual iPhone to confirm the model loads and runs inside WKWebView. The package build alone does not prove that the local model has enough memory or that every browser speech feature is available.
