# PULSE AI 3.4.7 — third-party voice components

PULSE AI downloads the Russian Kokoro-RU model files on first use and stores them in the current user's application data directory. Model files are not included in the Windows installer.

- Model repository: https://huggingface.co/zaakirio/kokoro-ru
- Upstream model card identifies the model weights as OpenRAIL and the source code as Apache-2.0. Preserve the upstream model card and terms when using or redistributing these weights.
- The Russian phonemizer uses the npm package `espeak-ng` (GPL-3.0-or-later). Its license applies to that component. Review GPL obligations before distributing a combined application.
- ONNX Runtime Node binding: MIT license; https://github.com/microsoft/onnxruntime
- Whisper.cpp remains covered by its upstream license in the existing Whisper resource folder.

The voice packs correspond to the upstream speakers named Sveta, Masha, and Dima. PULSE AI does not clone a user's voice.
