# Agent Instructions

Context, architectural invariants and coding conventions for AI coding agents working in NOP (npm package `nop-houdini-network-viewer`). Human contributors follow the same rules. The six pillars below are their only full list, and [docs/decisions/](./docs/decisions/README.md) explains the decisions behind them.

## 1. Project Overview & Core Pillars

NOP (`nop-houdini-network-viewer`) is a lightweight, embeddable interactive web viewer for SideFX Houdini node networks, inspired by Klee for Unreal Engine. Tagline: "View and share Houdini node networks on the web."

**Naming:** the product name is **NOP**, always in capitals in visible text (UI, docs, exporter dialogs), never lowercase on its own. Lowercase `nop` only appears inside technical names: the npm package `nop-houdini-network-viewer`, the CSS prefix `.nop-`, the exporter file `nop_exporter.py`. Never start a package or product name with `houdini-` (it would look official). The HTML tag `<houdini-network>` and the React components `HoudiniNetwork` / `RemoteHoudiniNetwork` keep their names. The product was called WOP until 2026-10-28; do not bring the old name back.

Every change must strictly follow our **6 Core Pillars**:
1. **Usability (Frictionless Workflow):** Exporting from Houdini and embedding on a website must require minimal steps (1-click Shelf export, 1-line `<houdini-network>` Web Component, `<HoudiniNetwork />` React component, or `<iframe>` embed).
2. **Authenticity (1:1 Houdini Look & Feel):** Visuals must match Houdini's native Network Editor (exact node proportions, SVG shapes, left/right flag bars, wire routing, dark grid, and node RGB colors). Ask the user for reference screenshots if any visual detail is ambiguous.
3. **Strictly View-Only (Pure Visualization):** The viewer is read-only. Visitors can pan, zoom, toggle fullscreen, dive into subnetworks, and inspect parameters/VEX, but CANNOT drag nodes, rewire connections, toggle flags, or edit parameter values. Do not reimplement Houdini editing logic.
4. **Modularity & Readability:** Keep files small, single-responsibility, and strongly typed using modern TypeScript, React, and `@xyflow/react` conventions.
5. **Documentation & Style Consistency:**
   - Document all public types, functions, and components using TSDoc (`/** ... */`).
   - **No Long Dashes Rule:** Never use em-dashes or en-dashes in documentation, comments, or UI strings. Use standard hyphens (`-`), colons (`:`), parentheses, or separate sentences for neutral international styling.
6. **Compatibility (Mobile & Cross-Browser):**
   - Base layout and display settings must work in Android and iOS views (Chrome on Android, Safari on iOS/iPadOS): responsive layout down to phone widths, a standard `viewport` meta tag, touch-friendly pan and pinch-zoom, tap targets of at least 44px, no hover-only interactions, and safe-area insets respected in fullscreen.
   - Target current versions of the major modern browsers (Chrome, Edge, Firefox, Safari, desktop and mobile). Only use web platform features that are broadly supported (MDN "Baseline"). Do not rely on experimental, flag-gated, non-standard, or vendor-prefix-only APIs and CSS.
   - When a feature is not universally available, feature-detect it and degrade gracefully (for example, the Fullscreen API is unavailable for regular elements on iPhone Safari, so fall back to a CSS full-viewport mode or hide the toggle).

## 2. Tech Stack & Commands

- **Framework:** React 19 (React 18 stays supported) + TypeScript (Strict) + `@xyflow/react` + Tailwind CSS + Vite
- **Houdini Exporter:** Python 3 (`hou` HOM API) inside `exporter/`
- **Windows PowerShell Note:** On Windows PowerShell where script execution policy blocks `npm.ps1` and `&&` is unsupported in PS 5.1, invoke `npm.cmd` and separate commands with `;`.
- **Install Dependencies:** `npm.cmd install`
- **Start Dev Server:** `npm.cmd run dev`
- **Typecheck:** `npm.cmd run check` (strict `tsc` for `src/` and the tests)
- **Lint:** `npm.cmd run lint` (ESLint: TypeScript, React hooks, JSX accessibility)
- **Test suite:** `tests/` and `exporter/tests/` (see [docs/TESTING.md](./docs/TESTING.md)). Run them as part of the definition of done:
- **Unit & Component Tests:** `npm.cmd test` (Vitest, `tests/unit/`, `tests/component/`)
- **Exporter Tests:** `npm.cmd run test:exporter` (Python `unittest` with a fake `hou`, `exporter/tests/`)
- **Exporter Tests in Houdini:** `npm.cmd run test:exporter:houdini` (`exporter/tests/houdini_session.py` in a real hython, then the exports against the JSON Schema and the viewer; needs a local Houdini and its license, about 2 minutes; set `HYTHON` if Houdini is not in its default folder)
- **Browser Tests:** `npm.cmd run test:e2e` (Playwright, `tests/e2e/`; first run `npx playwright install`)
- **Build Playground:** `npm.cmd run build` (output: `dist-playground/`)
- **Build Library / Web Component:** `npm.cmd run build:lib` (output: `dist/`)

### Definition of Done

A task is finished only when `check`, `lint`, `build` and `build:lib` pass, the test suite passes (`test`, `test:exporter`, and `test:e2e` for anything a visitor can see or touch), no new en or em dashes were added, a user-visible change has its changelog fragment in [changes/](./changes/README.md) (`changes/<issue>-<topic>.md`, never an edit of CHANGELOG.md), and [docs/ROADMAP.md](./docs/ROADMAP.md) is updated when the change moves the direction or the current state ([decision 0018](./docs/decisions/0018-changelog-fragments.md)). The `nop-verify` skill has the full list. Report failures with their output instead of skipping a step.

**Before committing an exporter change** (anything in `exporter/` outside `exporter/tests/`), run `npm.cmd run test:exporter:houdini` locally as well and report its result. The fake `hou` cannot show how real Houdini behaves. If the machine has no Houdini, say so instead of committing as if it had passed.

## 3. Critical Architectural Rules

- **Coordinate System Conversion (`src/schema/converter.ts`):**
  - Houdini Network Editor uses Cartesian coordinates (`+Y` goes UP) in network units (`1.0` unit = `100px`).
  - Browser / React Flow uses screen coordinates (`+Y` goes DOWN) in pixels.
  - Always invert Y when converting from Houdini to screen space (`screenY = -(houY + height) * UNIT_SCALE`).
- **Multi-Input Connector Guard:**
  - Houdini nodes like `merge` or `switch` report `maxInputs: 9999`. Never render individual `<Handle />` elements in an unbounded loop. Any node with `maxInputs > 4` renders a single wide multi-input bar handle.
- **Subnetwork Recursion Guard (`exporter/`):**
  - Built-in Houdini SOPs like `attribwrangle` or SideFX Labs nodes return `isSubNetwork() == True`. Only recurse into user-authored `subnet` nodes or unlocked/custom HDAs to prevent multi-megabyte JSON bloat.
- **Library Styles (`src/styles/`):**
  - The npm and web component builds have no Tailwind preflight (it would reset the host page). Viewer components must look right with only the scoped `.nop-root` reset in `src/styles/reset.css`.
  - The npm `style.css` is scoped to `.nop-root` at build time (`vite.lib.config.ts`), so every viewer element must render inside a `.nop-root` element: no portals to `document.body`.
  - Use `px` for sizes in viewer components (arbitrary values like `text-[11px]`, or the px-pinned theme tokens), never raw `rem`: `rem` follows the host page's root font size, even inside a Shadow DOM.
  - Size viewer layouts with container queries (`@container`, `@2xl:`) on the viewer, not viewport breakpoints, because embeds are often narrower than the page.
- **Operator Icons (`src/components/nodes/icons/`):**
  - Every icon is an original drawing registered as an `OperatorIconDef` (built-in SOPs in `sop/`, SideFX Labs in `labs/`). This repository holds only finished drawings: new drawings and redraws are made in the nop-icon-pipeline repository, which has the art bible (style, palette, workflow). Layout and legal rules: [docs/ICONS.md](./docs/ICONS.md).
  - SOP drawings load per domain through a generated index: after changing a drawing's `types` or `icons`, or adding or removing a drawing, run `npm run icons:index` ([decision 0014](./docs/decisions/0014-sop-icons-load-per-domain.md)).
  - You may inspect reference SVGs to understand their composition and shapes, but never copy SideFX or vendor SVG data and never draw likenesses of real people. Vendor logos used by Labs integrations are redrawn by hand (see [decision 0003](./docs/decisions/0003-original-icons-no-sidefx-assets.md)). SideFX reference icons stay in the icon pipeline's gitignored `local-refs/` folder: never copy them into this repository, `public/` or a build.

## 4. Security & Privacy Rules

The viewer renders untrusted JSON, and the exporter writes files people publish. Never weaken these. `npm run lint` enforces the HTML, `eval` and request rules below and the `rem` and portal rules of section 3 ([decision 0017](./docs/decisions/0017-corrections-become-checks.md)); a new exception goes into `eslint.config.js` only with the owner's agreement:

- No `dangerouslySetInnerHTML`, `innerHTML` or `eval` for anything that comes from a network file. Custom SVG icons are shown only through `<img>` data URIs (`svgDataUri.ts`).
- Every network file goes through `normalizeNetworkDocument` (`src/schema/normalize.ts`) before it is drawn. Look up file-provided maps (icons, custom shapes) with `Object.hasOwn`.
- Downloads use `fetchNetworkJson` (no credentials to other sites, size and time limits).
- Never add network calls that send a network file anywhere: the playground promises files stay in the browser. The feedback form sends only what its notice lists.
- Exporter: every exported free-text field goes through `scrub_path`; locked third-party assets stay closed unless the user confirms; SideFX icons are never read or embedded. See the `houdini-python-exporter` skill.
- Report security issues as described in [SECURITY.md](./SECURITY.md).

## 5. Git Conventions

Open work lives in [GitHub issues](https://github.com/emil-judin/nop-houdini-network-viewer/issues); [docs/ROADMAP.md](./docs/ROADMAP.md) keeps only the current state and the direction ([decision 0016](./docs/decisions/0016-issues-branches-and-commit-names.md)).

**Issue first.** Before changing any file:

1. Find the issue: the number the owner gave, or `gh issue list --search "<words>"`. Read it and its comments: the issue is the scope.
2. No issue fits: draft one with the `nop-issue-writer` skill, show it to the owner and run `gh issue create` only after they approve that text. The repository is public, so an issue never names private repositories' contents, customer files or unreleased plans the owner has not shared.
3. Work that turns up outside the scope gets its own issue (proposed the same way), not a detour on this branch.
4. No issue needed: Dependabot pull requests and the release commit.

**Branches.** From an up-to-date `main`, one issue per branch:

- `<issue>-<kebab-topic>`, two to four words: `42-stubs-outside-selection`.
- Reserved: `release/<version>` (release commit), `dependabot/` (the bot), `claude/` (temporary agent worktrees: rename to an issue branch before opening a pull request).
- Never merge one topic branch into another; branch again from `main`.

**Commits** follow [Conventional Commits](https://www.conventionalcommits.org/): `type(area): summary`.

- Types: `feat` (something new a user can see or use), `fix`, `docs`, `test`, `refactor`, `perf`, `build`, `ci`, `chore` (only when nothing else fits), `revert`.
- Areas: `viewer`, `schema`, `exporter`, `embed`, `playground`, `examples`, `icons`, `brand`, `docs`, `tests`, `ci`, `deps`, `release`. Leave the area out only when a change spans several.
- New icon drawings are `feat(icons)`, corrected ones `fix(icons)`. Never use `style` for anything visual: in Conventional Commits it means code formatting only.
- Summary: plain words, lowercase after the colon unless a name follows (`Copy to Points`, `Welcome card`), no full stop, no en or em dashes, the whole subject at most 72 characters.
- Body (optional, after a blank line): why, wrapped at 72. Footer: `Refs #<issue>`. A change that breaks the JSON schema or the component API gets `!` after the area and a `BREAKING CHANGE:` footer, also in `0.x`.
- Release commit: `chore(release): <version>`, tag `v<version>`.
- Pull request title in the same format; the body says what and why and ends with `Closes #<issue>`.

**Also:**

- One topic per commit. Commit or push only when the owner asks.
- Never commit `local-refs/`, `public/downloads/`, `complex-network.json`, build outputs or real customer exports (all gitignored).
- Review reports and progress logs are working files: never commit them. Record a lasting decision as a new record in [docs/decisions/](./docs/decisions/README.md).

## 6. Continuity & On-Demand Skills

- **Corrections become checks:** when the same mistake is corrected twice, propose a lint rule, a type or a test instead of another line here. Comments that describe a workaround link the issue that tracks its fix (`#123`); the lint fails otherwise.
- **Before starting work:** Find or propose the issue and branch as in section 5. Read the unreleased changes in [changes/](./changes/README.md), and [docs/ROADMAP.md](./docs/ROADMAP.md) when the direction matters.
- **While working:** When the scope or the plan changes, say so in a comment on the issue (`gh issue comment <n>`) after the owner agrees, so the issue stays the record of what was decided.
- **After completing a task:** Add user-visible changes as one fragment, `changes/<issue>-<topic>.md` (sections and one-line entries, see [changes/README.md](./changes/README.md); the release writes them into CHANGELOG.md), and write a decision record for anything a later change should not silently undo. The pull request closes the issue (`Closes #<issue>`); do not close issues by hand. Do not keep a separate progress log.
- **Specialized Skills** (in `.agents/skills/`, with pointers in `.claude/skills/` so Claude Code finds them):
  - `houdini-graph-renderer`: drawing the network, coordinates, viewer components.
  - `houdini-python-exporter`: the Houdini exporter, privacy rules, schema versioning.
  - `nop-icon-drawing`: where the operator icons live, their legal rules, and small fixes to live drawings.
  - `nop-verify`: the definition of done.
  - `nop-release`: release checklist.
  - `nop-issue-writer`: writing, rewriting and filing GitHub issues (templates, labels, writing rules).
