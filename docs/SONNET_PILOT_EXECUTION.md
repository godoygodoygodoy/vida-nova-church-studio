# Sonnet pilot: implementation brief

Date: 2026-12-05

## Decision

The first original Folia renderer to integrate into VNCS is **Sonnet** (sonnet). Do not substitute Fume or implement a CSS imitation. The renderer must be the original implementation from the pinned Folia source revision:

- Repository: https://github.com/chthollyphile/folia-major
- Commit: a82d000d077e4731427bff895db5dc6b3c3c8c7b
- Renderer entry: src/components/visualizer/sonnet/entry.tsx
- Main renderer: src/components/visualizer/sonnet/VisualizerSonnet.tsx
- Runtime: src/components/visualizer/sonnet/createSonnetPixiRuntime.ts

## Current VNCS state (verified at main 65b9285)

- vendor/folia-source is a Git submodule pinned to the revision above.
- src/modules/lyrics/foliaAdapter.ts converts VNCS LyricDocument into a local timed-line shape and finds the current line index. It is not connected to a Folia renderer.
- src/modules/lyrics/visualizers.tsx contains VNCS-authored CSS preview modes, not the original Folia renderer. It currently advertises eight styles and does not include Sonnet.
- LyricsStudioPage.tsx is an experimental local preview using demo lyrics and optional local audio. It is not connected to the worship-service live projection session.
- LiveOutput.tsx renders presentation slides for screen and stage/return output. There is no lyric-visualizer output role/session yet.
- The host package currently declares React, React DOM and Three.js only. Sonnet is a PixiJS renderer and its full runtime dependency closure has not been added.
- CI checks out submodules recursively and uses Node 24. It runs npm ci, npm test, and npm run build.

## Important source findings

Sonnet is not a small standalone component. The upstream renderer imports the shared Folia visualizer contract and shell, Framer Motion MotionValue, i18n, Pixi runtime host, render-quality hooks, visualizer runtime/song handover, Folium tuning registry, settings store, beat-effect services, theme/font utilities, and a substantial Sonnet-specific Pixi scene/program implementation.

The upstream entry also registers Sonnet tuning/settings and quick controls. The full dependency closure must be mapped from imports before copying anything. Do not copy Folia's application shell, music providers, authentication, cloud sync, player/backend, or unrelated stores.

The upstream contract uses timed Line[], a motion-value playback clock, current line index, theme, audio power and audio bands, plus optional metadata, subtitles, background, pause/static/preview flags and Sonnet tuning. VNCS needs a host adapter that supplies the minimum valid contract without importing Folia's unrelated application state.

## Required implementation sequence

1. **Dependency closure and provenance**
   - Recursively enumerate all relative imports from Sonnet's entry, renderer, Pixi runtime, Sonnet directory, shared Pixi host/runtime, shell, theme/font helpers and tuning definitions.
   - Classify each import as renderer-required, optional UI/settings, Folia-app-only, or external package.
   - Import the complete renderer-required source slice with original copyright headers and source notices intact. Mark VNCS compatibility changes.
   - Add only required external dependencies. Do not downgrade VNCS React/Three versions without evidence.
   - Keep Folia source pinned; do not edit the submodule upstream checkout in place.

2. **Manual playback first**
   - Manual mode is the VNCS default.
   - Advancing/returning a lyric line updates the active line and scene deterministically. Do not require audio analysis or an audio MotionValue for manual operation.
   - Provide a stable clock value for animation/transition timing if Sonnet's runtime requires one; document the clock semantics.
   - Preserve the existing audio-sync mode as optional, but do not wire it before manual mode passes.

3. **VNCS live lyric session**
   - Define a typed live lyric session separate from presentation-slide state.
   - Session must include session ID/sequence, lyric document, current line index, playback mode, current time, paused state, visualizer mode/tuning/theme, and metadata.
   - Operator commands (next/previous, select line, pause/resume, stop, black) update the authoritative main-process session through validated IPC.
   - Projection output subscribes to the session and renders Sonnet. Keep operator controls independent of the output window.
   - Handle renderer reload/recovery without losing the current line/session. Reject stale sequence updates.
   - Do not overload presentation ProjectionState.current with lyric-only data unless a carefully typed discriminated union is introduced and all consumers/tests are updated.

4. **Sonnet vertical slice**
   - Integrate Sonnet only; expose it in the style picker with an accurate label and explicit original-source attribution.
   - Support required theme, typography, background, subtitle and tuning inputs with safe VNCS defaults.
   - Add a fallback/error boundary: if Pixi initialization fails, keep the operator informed and do not crash the projection host.
   - Preserve a non-Folia fallback only as an explicit fallback, never label it Sonnet.

5. **Audio synchronization later**
   - Connect the actual VNCS audio player clock, not the local demo audio element.
   - Feed real audio power/bands only when the player exposes valid analysis. If unavailable, provide deterministic neutral values rather than fabricated analysis.
   - Test seek, pause, resume, track changes, missing audio, and drift.

6. **Validation**
   - Add unit tests for adapter conversion, empty/malformed lyrics, current-line boundaries, manual next/previous, sequence ordering and session recovery.
   - Add renderer integration tests or a browser smoke test proving the original Sonnet component mounts and draws a frame.
   - Run npm test and npm run build with the recursive submodule checkout.
   - Run the Windows installer workflow and inspect the artifact contents for all required runtime assets.
   - Manual visual checks are still required at 16:9 projection resolution and with long lyrics. CI cannot certify visual quality or physical multi-monitor behavior.

## Acceptance criteria

- Sonnet is the actual upstream renderer from the pinned Folia commit, not a local imitation.
- Manual mode is the default and operator navigation controls the displayed line.
- Operator and telão remain separate windows; the telão recovers without losing session position.
- The output remains stable when there is no audio analysis or audio file.
- Typecheck, automated tests, renderer smoke test and Windows packaging pass.
- Attribution, AGPL-3.0 notices and corresponding-source obligations are reviewed before any public Beta distribution.

## Implemented preview

Lyrics Studio loads the pinned Folia `SonnetPixiRuntime` and `compileSonnetProgram` on demand. Vite resolves both from the submodule, including the original scene construction, typography, camera, effects, transition evaluation, icon textures, shaders, and default tuning. The upstream files are unchanged. The host uses PixiJS 8.21.0, Framer Motion 13.4.3, Pretext 0.0.9, and Lucide React 1.48.0. Pixi's CSP compatibility entry point leaves the Electron CSP intact.

The VNCS React host owns mounting, disposal, error feedback, the theme, and the time source. Each manual command seeks to the selected line's authored time and renders one frame. This validates scene evaluation at controlled timestamps. Continuous manual animation and playback transport belong to the live-session step. Blank lines are skipped by the preview compiler without rewriting other timestamps. VNCS passes no audio power or frequency bands without an audio source. The existing audio-file preview remains local to Lyrics Studio.

The dependency boundary excludes Folia's application shell, settings panels, audio player, provider services, and cloud features. Sonnet's npm dependencies are build-time inputs. Electron Builder ships the Vite output with the runtime and its assets. The source revision, attribution, and AGPL-3.0 text are tracked in `vendor/folia`. The installer includes the license and provenance notice. Before distributing a build, review the corresponding source for the combined work, including host adaptations and the scripts needed to build it.

## Manual live projection

In Lyrics Studio, choose **Sonnet (Folia)** in manual mode and click **Projetar Sonnet**. The operator controls the live line independently of the preview. The Electron main process owns the lyric document, cue, clock anchor, and sequence. Its lyric IPC channels validate the operator and payload. Output windows have read-only access and restore the active cue from a snapshot on reload. Starting conventional projection ends the lyric session. Starting Sonnet opens the configured congregation output or a windowed output when no display has been assigned.

The congregation output advances the runtime clock within the selected cue and holds at its end. Pause freezes that position, resume continues within the same cue, and selection seeks to the authored timestamp. The return displays the active text and can show the next line according to the existing projection profile. The manual session uses the VNCS palette and default Folia tuning. Physical monitor topology is shared with conventional projection.

## Remaining validation and integration

A dedicated VNCS player clock was unavailable in this revision. Optional audio synchronization requires that clock and its seek, pause, track-change and analysis contracts. Persisted tuning controls and visual inspection of typography, motion, and legibility on a physical telão remain to be validated before a Beta. Automated desktop coverage checks reload with Sonnet on the congregation output. Physical hot-plug and three-monitor behavior still need a separate test.
