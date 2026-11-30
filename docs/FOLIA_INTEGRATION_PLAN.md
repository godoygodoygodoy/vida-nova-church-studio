# Folia visualizer integration plan

## Goal

Replace the current VNCS placeholder lyric effects with Folia's actual visualizer implementations, not visual imitations or renamed CSS animations.

## Pinned source

Folia `chthollyphile/folia-major`, commit `a82d000d077e4731427bff895db5dc6b3c3c8c7b`. See [vendor/folia/UPSTREAM.md](../vendor/folia/UPSTREAM.md) and [vendor/folia/LICENSE](../vendor/folia/LICENSE).

## Host boundary

VNCS owns:
- Electron lifecycle, preload and validated IPC.
- Audio selection/playback and the authoritative playback clock.
- SQLite song/lyric persistence.
- Worship-service and projection routing.
- VNCS branding and the rest of the church-studio modules.

The Folia-derived layer owns:
- Original visualizer renderers and their supporting scene/layout code.
- Visualizer registry and lazy loading.
- Background/backdrop rendering and transitions.
- Per-visualizer tuning and preview controls.

A typed adapter will translate VNCS `LyricDocument` data into the exact timed-line/runtime contract required by the imported Folia renderer. The adapter must not fork or rewrite the visual effects themselves unless a compatibility patch is unavoidable and clearly marked.

## Import sequence

1. **Foundation:** inspect upstream runtime contracts, types, theme, audio-band and motion-value dependencies; establish provenance and license tracking.
2. **First renderer vertical slice:** import one complete original renderer with all of its local dependencies, registry entry, backdrop/shell requirements, styles and required package dependencies. Keep the current VNCS preview available as a fallback until this slice builds and runs.
3. **Shared renderer runtime:** port the original renderer registry, shell/backdrop, style transitions and tuning infrastructure required by additional styles.
4. **Remaining original styles:** import each renderer as a dependency-closed slice, retaining upstream source notices and documenting compatibility modifications.
5. **VNCS integration:** connect the existing audio player clock, lyric storage and projection output. Keep operator controls in VNCS.
6. **Validation:** automated tests, typecheck/build, manual preview at projection aspect ratios, resize and long-song performance checks.

## Explicit exclusions

Do not import Folia's full music-player/backend, online music providers, authentication, cloud sync, unrelated UI, or desktop shell. Do not replace VNCS or its Bible, services, presentations, or projection management.

## Acceptance criteria

- Each imported mode renders the actual upstream implementation, not a CSS approximation.
- Word/line timing remains synchronized with the VNCS playback clock.
- Backgrounds and style transitions work across mode changes.
- The projection window remains independent of operator controls.
- The VNCS build and tests pass; manual visual verification is recorded separately.
- Attribution, AGPL-3.0 terms, and source-disclosure obligations are preserved.
