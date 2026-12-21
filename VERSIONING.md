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

## Current work: Beta 1.5
- Working branch: `pulse-ai-desktop-beta-1.5-work`
- Base: Beta 1.4
- Change: make all interface text consistently readable in a soft light-gray tone, including controls that previously inherited dark text.
- Build/test status: pending GitHub Actions.

## Rules
- Preserve each beta in its own immutable archive branch and release artifact.
- Develop the next beta on a separate working branch. Keep each previous beta branch unchanged as a rollback point.
- Never label an untested build as verified.
- Record changes and test results in `CHANGELOG.md`.