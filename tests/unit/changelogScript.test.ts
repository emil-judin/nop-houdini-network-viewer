import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// scripts/changelog.mjs (decision 0018), run as `npm run lint` and the release run it: in a plain Node
// process on a fresh folder under os.tmpdir() with its own CHANGELOG.md and changes/.

const SCRIPT = join(process.cwd(), 'scripts', 'changelog.mjs');
const HEAD = '# Changelog\n\n## Unreleased\n\nPointer to changes/.\n\n';
const OLD_RELEASE = '## 0.1.0-alpha.1 (2026-10-27, tester release)\n\n### Added\n- First release.\n';
// Built from code points so this file contains no long dash
const EM_DASH = String.fromCharCode(0x2014);

let root: string;

function write(path: string, text: string): void {
  writeFileSync(join(root, path), text);
}

function run(...args: string[]): { status: number | null; out: string } {
  const result = spawnSync(process.execPath, [SCRIPT, '--root', root, ...args], { encoding: 'utf8' });
  return { status: result.status, out: `${result.stdout}${result.stderr}` };
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'nop-changelog-'));
  mkdirSync(join(root, 'changes'));
  write('CHANGELOG.md', HEAD + OLD_RELEASE);
  write('changes/README.md', 'How to write a fragment. Any text.\n');
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('changelog --check', () => {
  it('accepts fragments with several sections and skips the README', () => {
    write('changes/12-node-search.md', '### Added\n- Node search.\n\n### Fixed\n- A bug.\n');
    const result = run('--check');
    expect(result.out).toContain('1 fragment(s), no problems');
    expect(result.status).toBe(0);
  });

  it.each([
    ['node-search.md', '### Added\n- Entry.\n', 'name it <issue>-<topic>.md'],
    ['12-Node_Search.md', '### Added\n- Entry.\n', 'name it <issue>-<topic>.md'],
    ['12-search.md', '### New\n- Entry.\n', 'unknown section "New"'],
    ['12-search.md', '### Added\n- One.\n### Added\n- Two.\n', 'appears twice'],
    ['12-search.md', '- Entry without a section.\n', 'entry before the first'],
    ['12-search.md', '### Added\n- Entry that goes on\n  over a second line.\n', 'one line per entry'],
    ['12-search.md', '### Added\n', 'has no entries'],
    ['12-search.md', '\n', 'no sections'],
    ['12-search.md', `### Added\n- Search ${EM_DASH} fast.\n`, 'en or em dash'],
  ])('refuses %s with %j', (name, text, message) => {
    write(`changes/${name}`, text);
    const result = run('--check');
    expect(result.out).toContain(message);
    expect(result.status).toBe(1);
  });

  it('refuses entries written under "Unreleased" in CHANGELOG.md', () => {
    write('CHANGELOG.md', `${HEAD}### Added\n- Written the old way.\n\n${OLD_RELEASE}`);
    const result = run('--check');
    expect(result.out).toContain('entries go into changes/');
    expect(result.status).toBe(1);
  });
});

describe('changelog --release', () => {
  it('writes the fragments under "Unreleased" in section order and by issue number, then deletes them', () => {
    write('changes/9-later-fix.md', '### Fixed\n- Fix from issue 9.\n');
    write('changes/30-feature.md', '### Added\n- Feature from issue 30.\n');
    write('changes/7-feature.md', '### Changed\n- Change from issue 7.\n\n### Added\n- Feature from issue 7.\n');

    const result = run('--release', '0.1.0-alpha.2', '--note', 'tester release', '--date', '2026-12-01');

    expect(result.status).toBe(0);
    expect(readFileSync(join(root, 'CHANGELOG.md'), 'utf8')).toBe(
      HEAD +
        '## 0.1.0-alpha.2 (2026-12-01, tester release)\n\n' +
        '### Added\n- Feature from issue 7.\n- Feature from issue 30.\n\n' +
        '### Changed\n- Change from issue 7.\n\n' +
        '### Fixed\n- Fix from issue 9.\n\n' +
        OLD_RELEASE,
    );
    expect(existsSync(join(root, 'changes/7-feature.md'))).toBe(false);
    expect(existsSync(join(root, 'changes/README.md'))).toBe(true);
    expect(run('--check').status).toBe(0);
  });

  it.each([
    [['--release', 'next'], '--release needs a version'],
    [['--release', '0.1.0-alpha.1'], 'already has a section for 0.1.0-alpha.1'],
    [['--release', '0.1.0-alpha.2', '--date', '1 Dec'], '--date needs YYYY-MM-DD'],
  ])('refuses %j and changes nothing', (args, message) => {
    write('changes/7-feature.md', '### Added\n- Feature.\n');
    const result = run(...args);
    expect(result.out).toContain(message);
    expect(result.status).toBe(1);
    expect(readFileSync(join(root, 'CHANGELOG.md'), 'utf8')).toBe(HEAD + OLD_RELEASE);
    expect(existsSync(join(root, 'changes/7-feature.md'))).toBe(true);
  });

  it('refuses a release without fragments', () => {
    const result = run('--release', '0.1.0-alpha.2');
    expect(result.out).toContain('no fragments to release');
    expect(result.status).toBe(1);
  });
});
