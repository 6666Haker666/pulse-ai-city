# PULSE AI Desktop Beta 3.4.7 — Neural Voice

- Replaces Windows SpeechSynthesis for voice conversations with local Kokoro-RU neural speech.
- Adds three Russian speaker options: Sveta, Masha, and Dima.
- Adds speech-rate control.
- Downloads the selected quantized ONNX model and speaker pack once into the user's application data folder; synthesis then works offline.
- The female voices share the 138 MB quantized base model. The male Dima voice uses a separate model file and is downloaded only when selected.
- Keeps local Whisper speech recognition and the existing 3.4.6 voice conversation flow.
- Keeps 3.4.4, 3.4.5, and 3.4.6 branches unchanged.

Known limitation: the Node.js phonemizer uses eSpeak NG's Russian rules. Some lexical stresses may be less accurate than the upstream Python RUAccent frontend. Review the third-party license notice before redistribution.
