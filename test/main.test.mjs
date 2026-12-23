// main.mjs as the Action starts it, with a stand-in for the installed Napex.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

const MAIN = join(import.meta.dirname, '..', 'src', 'main.mjs');
const made = [];
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

/** Runs main.mjs over a Napex whose code is `body`; it has `argv` and `write(flag, text)`. */
function runMain(body, inputs = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'napex-action-')));
  made.push(root);
  const bin = join(root, 'node_modules', '@napex', 'cli', 'packages', 'cli', 'bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(root, 'package.json'), '{"type":"module"}');
  writeFileSync(
    join(bin, 'napex.js'),
    `import { mkdirSync, writeFileSync } from 'node:fs'; import { dirname } from 'node:path';
     const argv = process.argv.slice(2);
     const write = (flag, text) => { const f = argv[argv.indexOf(flag) + 1]; mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, text); };
     ${body}`,
  );
  const output = join(root, 'output');
  const summary = join(root, 'summary');
  const env = { ...process.env, NAPEX_FOLDER: root, NAPEX_ARGS: '--all', NAPEX_WORKING_DIRECTORY: '.', GITHUB_WORKSPACE: root, GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary, ...inputs };
  const child = spawnSync(process.execPath, [MAIN], { env, encoding: 'utf8' });
  const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
  return { root, status: child.status, log: child.stdout, stderr: child.stderr, output: read(output), summary: read(summary) };
}

const FAILING = `write('--junit', '<testcase classname="A" name="a" time="0"><failure message="no" type="X">no ' + process.cwd() + ${JSON.stringify('/')} + 'A.cls</failure></testcase>'); write('--lcov', 'SF:A.cls\\nDA:1,1\\n');`;

test('a failed run has its outputs and summary, and then fails', () => {
  const run = runMain(`${FAILING} process.exit(1);`);
  assert.equal(run.status, 1);
  assert.match(run.output, /^junit=.+junit\.xml\nlcov=.+lcov\.info\n$/);
  assert.match(run.summary, /1 test failed/);
  assert.match(run.log, /::error title=Napex::1 test failed\./);
});

test('args and the working directory reach Napex as they are', () => {
  const run = runMain(`console.log(JSON.stringify({ argv, cwd: process.cwd() }));`, { NAPEX_ARGS: 'ATest "$(touch x)" --jobs 2', NAPEX_WORKING_DIRECTORY: 'node_modules' });
  const { argv, cwd } = JSON.parse(run.log.split(/\r?\n/).find((l) => l.startsWith('{')));
  assert.deepEqual(argv.slice(5), ['ATest', '$(touch x)', '--jobs', '2']);
  assert.equal(cwd, join(run.root, 'node_modules'));
});

test('workflow commands are off while Napex runs', () => {
  const lines = runMain(`console.log('::error::from a test');`).log.split(/\r?\n/);
  const token = /^::stop-commands::(.+)$/.exec(lines[0])[1];
  assert.ok(lines.indexOf('::error::from a test') < lines.indexOf(`::${token}::`));
});

test('a run that writes no files has empty outputs', () => {
  const run = runMain('process.exit(2);');
  assert.equal(run.status, 2);
  assert.equal(run.output, 'junit=\nlcov=\n');
  assert.match(run.summary, /did not run the tests/);
});

test('a wrong input is named', () => {
  const run = runMain('', { NAPEX_WORKING_DIRECTORY: 'nowhere' });
  assert.equal(run.status, 1);
  assert.match(run.log, /'working-directory' is not a folder: nowhere/);
});
