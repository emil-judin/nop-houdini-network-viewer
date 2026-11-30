# Architecture decision records

Short records of decisions that shape NOP and would be expensive to reverse. Each record states what was decided, why, and what follows from it. Smaller choices live in the code, the [CHANGELOG](../../CHANGELOG.md) and the git history.

| # | Decision | Status |
| :--- | :--- | :--- |
| [0001](./0001-view-only-viewer.md) | The viewer is strictly view-only | Accepted |
| [0002](./0002-houdini-fidelity-from-references.md) | Match Houdini's Network Editor, measured from screenshots | Accepted |
| [0003](./0003-original-icons-no-sidefx-assets.md) | Original operator icons, no SideFX assets | Accepted |
| [0004](./0004-exports-safe-as-a-screenshot.md) | Exports are as safe to share as a screenshot | Accepted |
| [0005](./0005-locked-assets-stay-closed.md) | Locked third-party assets stay closed | Accepted |
| [0006](./0006-network-files-are-untrusted.md) | Network files are untrusted input | Accepted |
| [0007](./0007-isolated-embeds.md) | Embeds are isolated from the host page | Accepted |
| [0008](./0008-small-web-component.md) | A small web component: load the rest on demand | Accepted |
| [0009](./0009-touch-and-fullscreen.md) | Touch: two fingers move the network, fullscreen replaces Fit | Accepted |
| [0010](./0010-one-repository-public-api.md) | One repository, the playground uses only the public API | Accepted |
| [0011](./0011-icon-workflow-family-micro-batches.md) | Icons are drawn in family micro-batches with a render, measure and critic gate | Accepted |
| [0012](./0012-icons-organized-by-domain-and-family.md) | Built-in SOP icons are organized by domain and visual family, not by batch number | Accepted |
| [0013](./0013-icon-pipeline-in-its-own-repository.md) | The icon pipeline lives in its own repository | Accepted |
| [0014](./0014-sop-icons-load-per-domain.md) | SOP icons load per domain | Accepted |
| [0015](./0015-stubs-for-wires-outside-a-selection.md) | Stubs for wires outside an exported selection | Accepted |
| [0016](./0016-issues-branches-and-commit-names.md) | Work starts from an issue; branches and commits are named after it | Accepted |
| [0017](./0017-corrections-become-checks.md) | Corrections become checks | Accepted |
| [0018](./0018-changelog-fragments.md) | Changelog entries are fragments; the roadmap does not repeat versions | Accepted |

## Add a record

1. Copy the shape of an existing record: **Context** (the problem and the forces), **Decision** (what we do), **Consequences** (what gets easier, what gets harder, what stays open).
2. Number it after the last record. Never reuse a number.
3. Add it to the table above.
4. When a decision changes, add a new record and mark the old one "Superseded by NNNN".
