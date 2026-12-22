# PULSE AI Desktop — Beta 3.1.0

## Message action bar refinement
- Moved copy, edit, and share actions out of the message bubble and into a separate row below it.
- Actions no longer overlap message text, regardless of message length.
- Removed button borders, fills, and visible labels; actions are clean icon-only controls.
- Kept actions available on hover and keyboard focus; on touch devices they remain visible.
- Aligned action icons to the left for assistant messages and to the right for user messages.
- Preserved existing copy, edit, and share behavior.

## Version
- Application version: 3.1.0.
- This is a separate work branch based on Beta 3.0; earlier version branches remain unchanged.

## Validation
- Windows x64 installer workflow runs the production Vite build and packages the Electron app.
