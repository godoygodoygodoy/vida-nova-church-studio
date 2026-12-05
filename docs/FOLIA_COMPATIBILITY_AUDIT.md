# Folia compatibility audit

Date: 2026-12-05

## Source of truth

- Upstream: https://github.com/chthollyphile/folia-major
- Pinned revision: `a82d000d077e4731427bff895db5dc6b3c3c8c7b`
- Upstream package version: `0.8.2`
- Upstream license: AGPL-3.0
- VNCS consumes the upstream repository through the `vendor/folia-source` Git submodule. The submodule keeps upstream files separate from VNCS adapters and must be checked out recursively in CI.

## Confirmed host baseline

VNCS currently uses React `^19.3.1`, React DOM `^19.3.1`, and Three.js `^0.187.0`. Folia declares React `^19.3.0`, React DOM `^19.3.0`, and Three.js `^0.185.1`. React is already on the compatible major/minor line. Three.js is newer in VNCS; do not downgrade or assume compatibility without building the selected renderers.

Folia also declares these relevant packages which are not currently declared by VNCS: Framer Motion `^13.4.3`, PixiJS `^8.21.0`, React Three Fiber `^9.8.1`, Drei `^10.7.8`, React Three Postprocessing `^3.1.2`, Paper Design React Shaders `^0.0.80`, Pretext `^0.0.9`, Lucide React `^1.48.0`, i18next `^26.4.2`, and react-i18next `^17.0.15`. Add only dependencies proven necessary by the selected renderer dependency closure; do not copy Folia's entire application dependency list.

Folia requires Node.js `>=24.0.0`. VNCS's workflow/runtime version must be checked before adopting any upstream build tooling. The visualizer source itself should be compiled by the VNCS Vite build, not by Folia's application scripts.

## Renderer inventory and naming

The pinned upstream registry contains these 18 built-in visualizer entries:

`cadenza`, `cappella`, `claddagh`, `classic`, `diorama`, `fume`, `hanabi`, `lumiere`, `machi`, `metaphor`, `monet`, `nebbia`, `partita`, `pendolo`, `sonnet`, `still`, `tempera`, `tilt`.

The existing VNCS preview advertises eight labels: Fume, Luminous, Mindscape, Partita, Cappella, Tilt, Diorama, and Pendolo. The upstream IDs are not identical: Folia has `lumiere` and `nebbia`, not `luminous` and `mindscape`. The intended product labels/mapping must be explicit; do not silently rename upstream IDs or claim that a similarly named mode is the same implementation.

## Runtime contract

The upstream `VisualizerSharedProps` requires, at minimum, a Framer Motion `MotionValue<number>` clock, current line index, timed `Line[]`, a complete theme, audio-power MotionValue, and audio-band MotionValues. Depending on the renderer it also consumes tuning, song metadata, backgrounds, subtitle options, and callbacks.

Upstream `Line` consists of `fullText`, start/end seconds, timed `Word[]`, and optional metadata. Upstream `Word` consists of text, start/end seconds, and optional syllables. VNCS `LyricDocument` already stores timed lines and words, so a typed conversion is feasible. VNCS currently has no shared Folia-compatible theme/audio-analysis runtime wired into the live projection path.

## VNCS integration boundary

- VNCS keeps Electron, preload/IPC, SQLite, music library, worship services, Bible, presentation management, and projection-window lifecycle.
- Folia-derived source stays under `vendor/folia-source` (upstream, pinned).
- VNCS compatibility code stays under `src/modules/lyrics/foliaAdapter.ts` and other clearly named host adapters.
- Do not import Folia's music providers, authentication, cloud sync, application shell, or unrelated backend.
- Current `LiveOutput` renders presentation slides and is not connected to the Lyrics Studio audio preview. The existing Lyrics Studio uses a local HTML audio element only. Connecting the actual VNCS player and projection requires a separate live lyric-session contract; it is not achieved by importing a renderer.

## Work status

- [x] Pinned upstream source is referenced as a recursive Git submodule.
- [x] License and provenance files exist in the VNCS repository.
- [x] Audited host React/Three versions and relevant upstream dependency gaps.
- [x] Identified the upstream renderer IDs and the existing VNCS label mismatch.
- [ ] Copy renderer source/assets into a self-contained vendored snapshot. The current submodule remains the source checkout; it is not a copied snapshot.
- [ ] Close dependencies for the chosen renderer set and verify the Electron/Vite build.
- [x] Added a typed VNCS LyricDocument-to-Folia timed-line conversion boundary and current-line lookup (not yet wired to the renderer or player).
- [ ] Connect the VNCS playback clock and audio analysis.
- [ ] Connect operator controls and the independent projection window.
- [ ] Import/configure each selected renderer and validate transitions, resize, performance, and packaging.

This audit is intentionally explicit about incomplete work. A source reference is not a working visualizer integration.
