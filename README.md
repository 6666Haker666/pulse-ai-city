# PULSE AI

PULSE AI is a private assistant interface for its owner. The iOS app is a Capacitor wrapper around the mobile web interface, with a Supabase Edge Function acting as the server-side authentication and AI gateway.

## Current iOS build

GitHub Actions workflow: `.github/workflows/build-ios-ipa.yml`

The workflow:
- validates the web app JavaScript before packaging;
- restores the original PULSE neon-brain artwork;
- creates the native iOS AppIcon asset catalog at all required iPhone/iPad/App Store sizes;
- syncs the web interface into the Capacitor iOS project;
- builds an unsigned Release app with Xcode;
- checks the built app bundle and icon asset catalog;
- packages and uploads `PULSE-AI-unsigned.ipa`.

The IPA is unsigned. It must be signed with a valid Apple development/distribution certificate before installation on a physical iPhone. A successful CI build is not the same as a real-device installation test.

## Owner sign-in

The backend supports two owner-only sign-in methods:

1. Telegram Mini App: validates Telegram's signed `initData`.
2. Standalone iOS app: requests a short-lived six-digit code from the PULSE Telegram bot, verifies that code on the server, then receives a seven-day signed access token.

The owner Telegram ID is pinned server-side. The client cannot choose an arbitrary Telegram account. The bot sends the sign-in code only to the owner's Telegram chat.

Before using native sign-in, the owner must have opened the PULSE bot chat and pressed Start at least once. The server secret `PULSE_BOT_TOKEN` must be configured in Supabase Edge Function secrets. Bot tokens and AI provider keys must never be placed in this repository or in the mobile app.

## AI provider configuration

The server keeps model keys private and selects a configured provider in this order:

1. `PULSE_CORE_URL` + `PULSE_CORE_TOKEN` — private PULSE inference runtime.
2. `GEMINI_API_KEY` — Gemini API.
3. `GROQ_API_KEY` — Groq chat completions.
4. `OPENROUTER_API_KEY` — OpenRouter chat completions (defaults to the free-model router).

Optional model overrides:
- `PULSE_GEMINI_MODEL` (defaults to `gemini-3.8-flash`)
- `PULSE_GROQ_MODEL` (defaults to `openai/gpt-oss-120b`)
- `PULSE_OPENROUTER_MODEL` (defaults to `openrouter/free`)

Configure keys only in Supabase Dashboard → Edge Functions → Secrets. If no provider is configured, login can work but chat returns a visible `MODEL_NOT_CONFIGURED` error instead of inventing an AI response. Free-model providers can impose usage limits and availability restrictions.

## Current interface

- `index.html`: chat UI, local chat history, local owner memory, Telegram Mini App support, standalone owner sign-in, Russian push-to-talk and speech playback.
- `manifest.webmanifest`, `assets/pulse-brain-icon.jpg.b64`, `sw.js`: PWA shell, original brain artwork, and cache.
- `local-core.html`, `knowledge.js`: experimental local WebGPU model loader, knowledge search, owner memory, and approved-example export.
- `scripts/capacitor-plugins.js`: native iOS speech-recognition bridge, bundled into the Capacitor app with esbuild.
- `training/`: an experimental from-scratch training pipeline.
- Supabase Edge Function `pulse-ai`: owner authentication, native Telegram-code login, and model inference gateway.
- Supabase Edge Function `pulse-api`: the existing PULSE AI CITY Telegram player authentication endpoint; kept separate from assistant chat.

## Honest limits

- The from-scratch training folder is a research pipeline, not a finished trained assistant. The included seed corpus is only a smoke test; it does not produce a capable model. Real pretraining needs a large licensed corpus, significant GPU compute, and quality/safety evaluation.
- The PULSE chat can use a configured remote model provider or a separately deployed private PULSE Core. It does not automatically train model weights from user conversations.
- Web search, file reading/writing, external app connectors, and autonomous task execution still require separate tools and permissioned integrations.
- iOS apps run inside Apple's application sandbox. PULSE cannot gain unrestricted control of iPhone settings or other apps. Supported actions must use approved iOS APIs, user permissions, App Intents, or Shortcuts.
- Native voice capture uses the Capacitor community Speech Recognition plugin (v8 for Capacitor 8), requests microphone/speech permissions, and uses Russian hold-to-talk. Actual microphone behaviour still requires a real-device test.
- No claim is made that the IPA has been installed or tested on a physical iPhone until that test is actually performed.
