/**
 * Changelog fragments (decision 0018). A pull request adds `changes/<issue>-<topic>.md` instead of
 * editing CHANGELOG.md, so two pull requests never conflict on the "Unreleased" lines:
 *
 *   ### Added
 *   - One line per entry, as it will read in the release notes.
 *
 *   ### Fixed
 *   - ...
 *
 *   node scripts/changelog.mjs --check
 *       Checks every fragment (part of `npm run lint`) and that "Unreleased" in CHANGELOG.md holds no
 *       entries.
 *   node scripts/changelog.mjs --release <version> [--note "tester release"] [--date YYYY-MM-DD]
 *       Writes the fragments into CHANGELOG.md as `## <version> (<date>, <note>)` under "Unreleased",
 *       sections in a fixed order, entries by issue number, then deletes the fragments.
 *   --root <dir> runs either mode on another folder (the tests use it).
 *
 * Plain Node, no dependencies.
 */
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SECTIONS = ['Added', 'Changed', 'Fixed', 'Removed', 'Security'];
const FRAGMENT_NAME = /^([1-9][0-9]*)-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const VERSION = /^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.]+)?$/;
const DATE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
// En dash and em dash, built from their code points so this file contains neither
const LONG_DASHES = new RegExp(`[${String.fromCharCode(0x2013, 0x2014)}]`);
const UNRELEASED = '## Unreleased';

/** Reads the command line: the mode and its options. */
function parseArgs(argv) {
  const args = { root: fileURLToPath(new URL('..', import.meta.url)) };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check') args.mode = 'check';
    else if (arg === '--release') {
      args.mode = 'release';
      args.version = argv[++i];
    } else if (arg === '--note') args.note = argv[++i];
    else if (arg === '--date') args.date = argv[++i];
    else if (arg === '--root') args.root = argv[++i];
    else throw new Error(`unknown argument ${arg}`);
  }
  return args;
}

/** Parses one fragment into its sections. Problems go into `errors` as `file:line: message`. */
function parseFragment(text, file, errors) {
  const sections = new Map();
  let current = null;
  text.split(/\r?\n/).forEach((line, index) => {
    const where = `${file}:${index + 1}`;
    if (LONG_DASHES.test(line)) errors.push(`${where}: en or em dash, use a hyphen, colon or parentheses`);
    if (line.trim() === '') return;
    const heading = /^### (.+)$/.exec(line);
    if (heading) {
      const name = heading[1].trim();
      if (!SECTIONS.includes(name)) errors.push(`${where}: unknown section "${name}" (${SECTIONS.join(', ')})`);
      else if (sections.has(name)) errors.push(`${where}: section "${name}" appears twice`);
      else sections.set(name, []);
      current = name;
      return;
    }
    if (/^- \S/.test(line)) {
      if (current === null) errors.push(`${where}: entry before the first "### <section>" heading`);
      else sections.get(current)?.push(line);
      return;
    }
    errors.push(`${where}: expected "### <section>", "- <entry>" or a blank line (one line per entry)`);
  });
  if (sections.size === 0) errors.push(`${file}: no sections`);
  for (const [name, entries] of sections) {
    if (entries.length === 0) errors.push(`${file}: section "${name}" has no entries`);
  }
  return sections;
}

/** Reads and checks every fragment, in issue number order. */
function readFragments(root, errors) {
  const dir = join(root, 'changes');
  if (!existsSync(dir)) return [];
  const fragments = [];
  for (const name of readdirSync(dir)) {
    if (name === 'README.md') continue;
    const match = FRAGMENT_NAME.exec(name);
    if (!match) {
      errors.push(`changes/${name}: name it <issue>-<topic>.md, like the branch (42-stubs-outside-selection.md)`);
      continue;
    }
    const sections = parseFragment(readFileSync(join(dir, name), 'utf8'), `changes/${name}`, errors);
    fragments.push({ name, issue: Number(match[1]), sections });
  }
  return fragments.sort((a, b) => a.issue - b.issue || a.name.localeCompare(b.name));
}

/** Finds the "Unreleased" section: the line after its heading and the line of the next `## `. */
function findUnreleased(lines) {
  const start = lines.findIndex((line) => line.trim() === UNRELEASED);
  if (start === -1) return null;
  let end = lines.findIndex((line, i) => i > start && line.startsWith('## '));
  if (end === -1) end = lines.length;
  return { start, end };
}

/** Checks that "Unreleased" in CHANGELOG.md holds no entries: they belong in fragments. */
function checkChangelog(lines, errors) {
  const unreleased = findUnreleased(lines);
  if (!unreleased) {
    errors.push(`CHANGELOG.md: no "${UNRELEASED}" heading`);
    return null;
  }
  for (let i = unreleased.start + 1; i < unreleased.end; i += 1) {
    if (/^(- |### )/.test(lines[i])) {
      errors.push(`CHANGELOG.md:${i + 1}: entries go into changes/<issue>-<topic>.md, not under "Unreleased"`);
    }
  }
  return unreleased;
}

/** Builds the release section from the fragments. */
function releaseSection(fragments, heading) {
  const out = [heading];
  for (const section of SECTIONS) {
    const entries = fragments.flatMap((fragment) => fragment.sections.get(section) ?? []);
    if (entries.length > 0) out.push('', `### ${section}`, ...entries);
  }
  return out;
}

/** Today in the local time zone, as YYYY-MM-DD. */
function today() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.mode) throw new Error('use --check or --release <version>');
  const changelogPath = join(args.root, 'CHANGELOG.md');
  const text = readFileSync(changelogPath, 'utf8');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const errors = [];
  const fragments = readFragments(args.root, errors);
  const unreleased = checkChangelog(lines, errors);

  if (args.mode === 'release') {
    const date = args.date ?? today();
    if (!args.version || !VERSION.test(args.version)) errors.push('--release needs a version like 0.1.0-alpha.10');
    if (!DATE.test(date)) errors.push('--date needs YYYY-MM-DD');
    if (fragments.length === 0) errors.push('changes/ has no fragments to release');
    if (lines.some((line) => line === `## ${args.version}` || line.startsWith(`## ${args.version} `))) {
      errors.push(`CHANGELOG.md already has a section for ${args.version}`);
    }
  }
  if (errors.length > 0) {
    for (const error of errors) console.error(error);
    console.error(`changelog: ${errors.length} problem(s).`);
    process.exit(1);
  }
  if (args.mode === 'check') {
    console.log(`changelog: ${fragments.length} fragment(s), no problems.`);
    return;
  }

  const note = args.note ? `, ${args.note}` : '';
  const heading = `## ${args.version} (${args.date ?? today()}${note})`;
  const section = releaseSection(fragments, heading);
  lines.splice(unreleased.end, 0, ...section, '');
  writeFileSync(changelogPath, lines.join(eol));
  for (const fragment of fragments) rmSync(join(args.root, 'changes', fragment.name));
  console.log(`changelog: wrote ${heading} from ${fragments.length} fragment(s) and deleted them.`);
}

try {
  main();
} catch (error) {
  console.error(`changelog: ${error.message}`);
  process.exit(1);
}
