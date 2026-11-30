# Changelog fragments

Every pull request with a user-visible change adds one file here instead of editing [CHANGELOG.md](../CHANGELOG.md), so pull requests do not conflict on the same lines ([decision 0018](../docs/decisions/0018-changelog-fragments.md)). Changes nobody notices outside the repository (CI, refactoring without an effect) need no fragment.

- **Name:** `<issue>-<topic>.md`, the same as the branch: `changes/42-stubs-outside-selection.md`.
- **Content:** one or more sections, `### Added`, `### Changed`, `### Fixed`, `### Removed` or `### Security`, each with one-line entries (`- ...`) written as they will read in the release notes. Write links as seen from the repository root, like in CHANGELOG.md (`docs/SCHEMA.md`, not `../docs/SCHEMA.md`).
- **Check:** `npm run lint` checks every fragment (`node scripts/changelog.mjs --check`).
- **Release:** `npm run changelog -- --release <version> --note "tester release"` writes all fragments into CHANGELOG.md, sections in the order above and entries by issue number, and deletes them (the `nop-release` skill).

```markdown
### Added

- Find a node by name or operator type, like Houdini's Find Node: `Ctrl+F` or the search button opens a search field.

### Fixed

- Fitting the view frames the node names too, so a node at the right edge no longer loses its name.
```
