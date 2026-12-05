# Folia upstream source

This directory records the upstream project used for the VNCS lyrics/visualizer integration.

- Project: [Folia](https://github.com/chthollyphile/folia-major)
- Upstream repository: https://github.com/chthollyphile/folia-major
- Pinned upstream commit: `a82d000d077e4731427bff895db5dc6b3c3c8c7b`
- Upstream license: GNU Affero General Public License v3.0 (AGPL-3.0)
- Upstream license file: [LICENSE](./LICENSE)

## Scope

The planned integration is limited to Folia's lyrics presentation and visualizer systems: renderer implementations, visualizer registry, backdrop/background layers, style transitions, tuning, and the minimum shared runtime they require.

VNCS remains the host application. Its Electron main process, preload/IPC boundary, SQLite persistence, Bible, services, presentations, branding, and projection controls remain independent. Folia's music-source providers and unrelated player/backend features are not being imported as part of this work.

## Provenance and notices

Folia is Copyright (C) its respective authors and contributors. Original copyright headers and notices must remain with copied files. Changes made for VNCS must be marked as modifications. This project must retain this license and provide the corresponding source when distributing a combined derivative covered by AGPL-3.0.

The upstream README also states that the source is intended for personal study, technical exchange, and non-profit testing, and not for commercial use. This integration is being developed for study and non-commercial testing only.

## Import status

The Lyrics Studio preview builds the original Sonnet runtime and its program compiler directly from the pinned source tree. [The pilot notes](../../docs/SONNET_PILOT_EXECUTION.md) record the scope and host adaptations. To reproduce the preview build from source, initialize the pinned submodule with `git submodule update --init --recursive` before running `npm ci` and `npm run build`.
