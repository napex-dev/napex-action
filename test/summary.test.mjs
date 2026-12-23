import assert from 'node:assert/strict';
import { test } from 'node:test';
import { summaryOf } from '../src/summary.mjs';

const passed = { className: 'ATest', name: 'ok', outcome: 'passed' };
const failed = (detail, name = 'bad') => ({ className: 'ATest', name, outcome: 'failed', message: detail, detail });
const gap = (name) => ({ className: 'ATest', name, outcome: 'gap', message: 'not implemented: Approval.isLocked(String) (force-app/ATest.cls:4:31)' });

test('a green run', () => {
  const text = summaryOf({ exitCode: 0, tests: [passed], files: [{ file: 'A.cls', lines: 3, covered: 2, uncovered: [7] }] });
  assert.match(text, /✅ Apex tests passed/);
  assert.match(text, /\| 1 \| 0 \| 0 \| 66\.6% \|/);
  assert.match(text, /A\.cls<\/code> \| 66\.6% \| 2\/3 \| 7 \|/);
});

test('failures show their message, and it cannot become markup', () => {
  const text = summaryOf({ exitCode: 1, tests: [passed, failed('</pre><img src=x>\n\n# big | **x**')], files: [] });
  assert.match(text, /❌ Apex tests failed\n\n1 test failed\./);
  assert.doesNotMatch(text, /<img|# big|\*\*x/);
});

test('Gaps are grouped by feature, and one alone says how to allow it', () => {
  const failing = summaryOf({ exitCode: 1, tests: [gap('a'), gap('b')], files: [] });
  assert.match(failing, /Approval\.isLocked\(String\)<\/code> \| 2 \|/);
  assert.match(failing, /--allow-gaps/);
  const allowed = summaryOf({ exitCode: 0, tests: [{ ...gap('a'), outcome: 'allowed gap' }], files: [] });
  assert.match(allowed, /✅/);
  assert.match(allowed, /### Gaps/);
});

test('a run that failed with every test green points to the log', () => {
  assert.match(summaryOf({ exitCode: 1, tests: [passed, { ...gap('a'), outcome: 'allowed gap' }], files: [] }), /--min-coverage/);
});

test('no tests, and no files', () => {
  assert.match(summaryOf({ exitCode: 1, tests: [], files: [] }), /No test classes were found/);
  assert.match(summaryOf({ exitCode: 2 }), /did not run the tests/);
});

test("a large run stays under GitHub's limit of 1 MiB", () => {
  const tests = Array.from({ length: 5000 }, (_, i) => failed('<'.repeat(10_000), `m${i}`));
  const files = Array.from({ length: 5000 }, (_, i) => ({ file: `${i}.cls`, lines: 900, covered: 0, uncovered: Array.from({ length: 900 }, (_, n) => n * 2) }));
  const text = summaryOf({ exitCode: 1, tests, files });
  assert.ok(Buffer.byteLength(text) < 1024 * 1024);
  assert.match(text, /and 4950 more/);
});
