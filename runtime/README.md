# PULSE Core runtime

This is the first inference runtime for PULSE's own locally trained model.

## Contract
- Loads only a checkpoint already present on disk (local_files_only=True).
- Does not download pretrained weights or call third-party model APIs.
- Exposes GET /health and authenticated POST /v1/generate.
- Binds to localhost by default. Do not expose it directly to the public internet.
- Requires a random bearer token of at least 32 characters.
- Not yet connected to the Telegram/Supabase chat path.

## Start
Install packages from training/requirements.txt, train a checkpoint using training/README.md, then set:
- PULSE_MODEL_DIR: path to the completed checkpoint.
- PULSE_CORE_TOKEN: a long random secret (never commit it).
- Optional PULSE_CORE_HOST and PULSE_CORE_PORT.

Run: python runtime/pulse_core.py

The default training seed is only a smoke-test corpus. A model trained on it will produce poor output. Do not present it as a capable assistant.

## API
GET /health returns model-load status and device without exposing secrets.

POST /v1/generate requires Authorization: Bearer <PULSE_CORE_TOKEN> and JSON:
{"prompt":"<|user|>Привет<|assistant|>","max_new_tokens":128}

The server limits request size, prompt length, and generated tokens. For production, put it behind TLS and a trusted private network gateway, add rate limits, and keep the token in a secret manager.
