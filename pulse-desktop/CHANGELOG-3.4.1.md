# PULSE AI Desktop Beta 3.4.1 — Speed Optimization

- Switched local Ollama chat requests to the native `/api/chat` endpoint.
- Keep the selected local model warm for 30 minutes after a request to reduce repeated model-load delays.
- Set a predictable 4096-token context and conservative 128-token prompt batch for the 16 GB RAM / 4 GB VRAM laptop configuration.
- Leave GPU layer offload under Ollama automatic management; do not force all model layers into 4 GB VRAM.
- Return Ollama timing and generation metrics for future UI display.
- Cloud Qwen requests continue using the OpenAI-compatible endpoint and are not changed.
- No model weights, user model files, or existing 3.4.0 branch were modified.
