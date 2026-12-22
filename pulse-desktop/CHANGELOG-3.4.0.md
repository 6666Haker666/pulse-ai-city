# PULSE AI Desktop Beta 3.4.0

- Fixed Electron drag-region behavior so the app content is explicitly non-draggable and controls remain clickable.
- Restored reliable pointer interaction and text selection/focus for chat and project inputs.
- Added keyboard shortcuts: Ctrl/Cmd+K (new chat), Ctrl/Cmd+Shift+N (new chat), Ctrl/Cmd+Enter (send), Escape (close menus/settings); Enter sends and Shift+Enter inserts a newline in the composer.
- The composer receives focus when opening a fresh chat.
- Made the Tools menu functional with model status, AI settings, project opening, and new chat actions.
- Added periodic Ollama status refresh.
- Limited submitted conversation history to the latest 60 messages to stay within the backend request limit.
- Added a five-minute timeout for model requests and Electron syntax checks in the Windows build.
- Updated the displayed application version to 3.4.0.

- Hardened keyboard shortcut handling and automatic focus when starting a new chat.
- Added explicit error feedback when the project folder picker fails.

- Added Ctrl/Cmd+O (open project), Ctrl/Cmd+S (save selected file), and Ctrl/Cmd+Shift+P (settings).
- Improved network error reporting for remote model connections.
