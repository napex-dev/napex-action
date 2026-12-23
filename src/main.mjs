// Runs `napex test`, then sets the outputs and writes the job summary, and only then ends with the exit code of the run.

import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { testArgs } from './args.mjs';
import { readJunit } from './junit.mjs';
import { readLcov } from './lcov.mjs';
import { reasonOf, summaryOf } from './summary.mjs';

const { NAPEX_FOLDER, NAPEX_ARGS = '', NAPEX_WORKING_DIRECTORY = '.', GITHUB_WORKSPACE = process.cwd(), GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env;

/** One error on the run's page. The escapes are those of GitHub's workflow commands. */
const annotate = (message) => console.log(`::error title=Napex::${message.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')}`);

function run() {
  const cwd = resolve(GITHUB_WORKSPACE, NAPEX_WORKING_DIRECTORY);
  if (!statSync(cwd, { throwIfNoEntry: false })?.isDirectory()) throw new Error(`The input 'working-directory' is not a folder: ${NAPEX_WORKING_DIRECTORY}`);
  const reports = { junit: join(NAPEX_FOLDER, 'reports', 'junit.xml'), lcov: join(NAPEX_FOLDER, 'reports', 'lcov.info') };
  // The Action's own flags stand first, so a flag at the end of `args` that lacks its value cannot take one of them.
  const args = ['test', '--junit', reports.junit, '--lcov', reports.lcov, ...testArgs(NAPEX_ARGS)];

  // What a test prints is not for the runner to obey: workflow commands are off while Napex runs.
  const token = randomUUID();
  console.log(`::stop-commands::${token}`);
  const child = spawnSync(process.execPath, [join(NAPEX_FOLDER, 'node_modules', '@napex', 'cli', 'packages', 'cli', 'bin', 'napex.js'), ...args], { cwd, stdio: 'inherit' });
  console.log(`\n::${token}::`);
  if (child.error) throw child.error;
  // No status: a signal ended it.
  const exitCode = child.status ?? 1;

  // Without the workspace in front, a path in a message is the path in the repo.
  const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8').replaceAll(resolve(GITHUB_WORKSPACE) + sep, '') : undefined);
  const junit = read(reports.junit);
  const lcov = read(reports.lcov);
  const results = { exitCode, tests: junit === undefined ? undefined : readJunit(junit), files: lcov === undefined ? undefined : readLcov(lcov) };

  if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `junit=${junit === undefined ? '' : reports.junit}\nlcov=${lcov === undefined ? '' : reports.lcov}\n`);
  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, summaryOf(results));
  const reason = reasonOf(results);
  if (reason) annotate(reason);
  return exitCode;
}

try {
  process.exitCode = run();
} catch (err) {
  annotate(err.message);
  process.exitCode = 1;
}
