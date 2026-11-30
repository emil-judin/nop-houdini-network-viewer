# 0018: Changelog entries are fragments; the roadmap does not repeat versions

- **Status:** Accepted
- **Date:** 2026-11-30

## Context

Agents work on several issues at once, each on its own branch. Every merged pull request made the open ones conflict on the same lines and forced a rebase: of the 12 pull requests from #60 to #81, 10 added an entry at the top of "Unreleased" in `CHANGELOG.md`, 3 edited the Schema or Houdini lines of the roadmap's "Current state", and 2 bumped `SCHEMA_VERSION`. A `merge=union` attribute does not help, because GitHub ignores it for pull requests. Generating the changelog from commit subjects or pull request titles (release-please, GitHub's release notes) would lose the entries written for testers, and release-please expects squash merges and owns the version bumps.

## Decision

- **One fragment per pull request.** A user-visible change adds `changes/<issue>-<topic>.md`, named like its branch, with `### Added`, `### Changed`, `### Fixed`, `### Removed` or `### Security` sections and one-line entries, the pattern of towncrier and Changesets. Nobody edits "Unreleased" in `CHANGELOG.md`.
- **Checked in lint.** `npm run lint` runs `node scripts/changelog.mjs --check`: fragment names, sections, one line per entry, no long dashes, and no entries under "Unreleased". `tests/unit/changelogScript.test.ts` covers the script.
- **Written at release.** `npm run changelog -- --release <version> --note "tester release"` writes the fragments as the version's section (sections in the order above, entries by issue number) and deletes them. `release.yml` reads that section as before.
- **The roadmap does not repeat versions.** Its Schema line points to `SCHEMA_VERSION`, `docs/SCHEMA.md` and the CHANGELOG, its Houdini line to the README's Compatibility table. The definition of done asks for a roadmap update only when a change moves the direction or the current state.
- **The schema version is still bumped in the pull request** that changes the schema, so the "schema 1.x.y" marks in `docs/SCHEMA.md`, `src/schema/types.ts` and the JSON Schema are right on `main`, where the playground's exporter download is built. Two open schema changes still conflict on `SCHEMA_VERSION`; that conflict is the point where the second one takes the next number. The integration test compares with the constant instead of repeating the number.

## Consequences

- Two pull requests that change different code no longer conflict on the changelog or the roadmap.
- Unreleased entries are no longer readable in `CHANGELOG.md`: they are the files in `changes/` until the release.
- Links in a fragment are written as seen from the repository root, because they end up in `CHANGELOG.md`.
- The release has one more command, and its section is still read and edited by hand.
- Conflicts in source code stay possible; smaller pull requests and one agent per area at a time keep them rare.
