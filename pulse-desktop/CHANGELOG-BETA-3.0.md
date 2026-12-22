# PULSE AI Desktop — Beta 3.0

## Implemented in this build
- Chat message action bar appears on hover or keyboard focus; on touch devices it stays visible.
- Copy is available for both user and assistant messages.
- User messages can be edited: the selected prompt returns to the composer and later turns are removed so the conversation can be regenerated from that point.
- Share action uses the operating system/browser share sheet when available; otherwise it copies the message text for sharing.\n- Added a separate Agent action beside Send. It uses model tool-calling for web search, recursive project file listing, file reading, approved file writes, approved developer commands, and local memory search/save.\n- Agent can create new files in existing project folders and edit existing files; every create/write action requires confirmation. Existing files are backed up before edits.\n- Agent can run a restricted set of developer commands after a separate confirmation.\n- Local agent memory is stored on the PC and saving a memory item requires confirmation.
- Version bumped to 3.0.0.
- Separate Windows x64 build workflow and artifact.

## Existing capabilities retained from 2.3
- PULSE AI and PULSE AI Code modes with separate system instructions.
- Local Ollama chat connection and conversation history stored locally.
- Project folder selection, top-level project file browsing, file read/edit/save.
- Restricted command runner for selected developer tools, with a confirmation prompt and execution timeout.
- Blue user message bubbles and animated thinking indicator.

## Not yet implemented in this build
These are the next engineering milestones, not features to advertise as available yet:
- Autonomous multi-step agent loop with explicit approval before file writes or command execution.
- Recursive project indexing and reliable context retrieval across larger repositories.
- Integrated web search with source links and citations.
- Durable searchable memory across sessions and projects.
- Dedicated agent permissions, audit log, and rollback of file changes.
- Operating-system control beyond the existing limited project-folder tools.

## Build validation
- Electron IPC bridge and main-process syntax are checked in CI before packaging.
- CI runs Node syntax checks for the Electron main/preload files and packages the Windows x64 installer.

## Safety
PULSE AI must not silently run commands, overwrite files, install software, publish code, or control the computer. Sensitive project files such as .env files, private keys, and credential files are excluded from agent file access. Each consequential action must be previewed and explicitly approved by the user.