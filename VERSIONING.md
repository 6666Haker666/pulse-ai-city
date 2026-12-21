# PULSE AI Desktop — Beta version record

## Archived baseline: Beta 1.3
- Source tag: `v0.1.3`
- Source commit: `e682fca58e61af4853e3384fb26a37954a037aee`
- Immutable archive branch: `archive/pulse-ai-desktop-beta-1.3`
- The original source tag and archive branch must not be modified.

## Preserved baseline: Beta 1.4
- Working branch: `pulse-ai-desktop-beta-1.4-work`
- Commit: `fc59c2f7fc6869b370a7971cfb909d00c05ea77d`

## Preserved release: Beta 1.5
- Working branch: `pulse-ai-desktop-beta-1.5-work`
- Commit: `2e81113d6e6d32ebd2afea3be2fabba57d799c23`
- Windows x64 build: successful; artifact `PULSE-AI-Beta-1.5-Windows-x64` created.

## Preserved baseline: Beta 1.6
- Working branch: `pulse-ai-desktop-beta-1.6-work`
- Commit: `30833747a47ed54bea06a022194c83b5a222783f`
- Changes: removed the four welcome suggestion cards and anchored the composer at the bottom of the chat area.

## Current work: Beta 1.7
- Working branch: `pulse-ai-desktop-beta-1.7-work`
- Base: Beta 1.6.
- Changes in progress: remove the in-chat top navigation buttons; keep the conversation independently scrollable; anchor the composer at the bottom; use a slim, dark-gray draggable scrollbar.
- Windows x64 build and runtime verification: pending.

## Rules
- Preserve each beta in its own branch and release artifact.
- Develop the next beta on a separate working branch. Keep each previous beta branch unchanged as a rollback point.
- Never label an untested build as verified.
- Record changes and test results in `CHANGELOG.md`.
