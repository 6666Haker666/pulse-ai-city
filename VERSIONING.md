# PULSE AI Desktop — Beta versioning policy

## Rules

- Every delivered build has an explicit immutable version: `Beta 1.1`, `Beta 1.2`, `Beta 1.3`, and so on.
- Before changing a version, preserve its exact source in an archive branch and a release ZIP.
- Never overwrite or delete a previously delivered beta build.
- Develop the next version on a separate working branch created from the previous beta.
- Record each change, known issue, build result, and source commit in `CHANGELOG.md`.
- A beta is not marked verified until the Windows build completes and the app is launched and checked.
- If a new beta fails, return to the last verified beta archive.

## Naming

- Archive branch: `archive/pulse-ai-desktop-beta-X.Y`
- Working branch: `pulse-ai-desktop-beta-X.Y-work`
- Git tag: `pulse-ai-desktop-beta-X.Y`
- Release asset: `PULSE-AI-Desktop-Beta-X.Y.zip` and, when built, the installer.

## Current repository record

- Project: PULSE AI Desktop
- Available source snapshot: Beta 1.1 lineage
- Snapshot commit: `1d39fec0ef1d8fdd96b53a69bbfe8fa98a0162ec`
- Archive branch: `archive/pulse-ai-desktop-beta-1.1`
- Version 1.4 source archive has not yet been recovered. Do not label the available 1.1 source as 1.4.

## Before every future change

1. Confirm the current project and beta version.
2. Create and verify an immutable archive branch/tag.
3. Create a separate working branch for the next beta.
4. Make changes only on the working branch.
5. Build and test; then publish the ZIP and installer with the matching beta number.
6. Update `CHANGELOG.md` and this record.