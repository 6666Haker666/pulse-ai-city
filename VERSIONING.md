# PULSE AI Desktop — Beta version record

## Archived baseline: Beta 1.3
- Source tag: `v0.1.3`
- Source commit: `e682fca58e61af4853e3384fb26a37954a037aee`
- Immutable archive branch: `archive/pulse-ai-desktop-beta-1.3`
- The original source tag and archive branch must not be modified.

## Archived baseline: Beta 1.4
- Working branch: `pulse-ai-desktop-beta-1.4-work`
- Base commit: `fc59c2f7fc6869b370a7971cfb909d00c05ea77d`
- This branch is preserved unchanged as the rollback point.

## Preserved release: Beta 1.5
- Working branch: `pulse-ai-desktop-beta-1.5-work`
- Commit: `2e81113d6e6d32ebd2afea3be2fabba57d799c23`
- Windows x64 build: successful; artifact `PULSE-AI-Beta-1.5-Windows-x64` created.

## Current work: Beta 1.6
- Working branch: `pulse-ai-desktop-beta-1.6-work`
- Base: Beta 1.5
- Changes: remove the four welcome suggestion cards and keep the message composer anchored at the bottom of the chat area, with the conversation above it.

## Rules
- Preserve each beta in its own immutable archive branch and release artifact.
- Develop the next beta on a separate working branch. Keep each previous beta branch unchanged as a rollback point.
- Never label an untested build as verified.
- Record changes and test results in `CHANGELOG.md`.