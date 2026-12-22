# PULSE AI Desktop Beta 3.2.0

## Changes
- Removed the separate autonomous-agent mode and its IPC execution endpoint.
- Kept ordinary project workspace features: project selection, file reading/editing, and terminal with user confirmation.
- Added on-demand web search in normal chat when the user explicitly asks to search online. Results are DuckDuckGo titles, snippets, and links; this is not full-page extraction or verified citation retrieval.
- Added text-to-image generation in chat through the OpenAI Images API (gpt-image-1).
- Added a separate OpenAI image API key field in Settings. The key is stored using Electron safeStorage when available.
- Added image previews to chat messages. Generated image payloads are not written into the local chat-history storage.
- Kept PULSE AI and PULSE AI Code modes.
- Updated version to 3.2.0.

## Requirements and limitations
- Image generation requires an OpenAI API key with image-generation access and may incur API charges. It is not powered by the local Ollama model.
- The API key is configured in Settings > Image generation.
- Web search currently returns search-result snippets and links, not full-page content.
- Windows installer build validation does not replace runtime testing on the user's PC.
