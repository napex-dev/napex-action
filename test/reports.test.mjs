import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readJunit } from '../src/junit.mjs';
import { ranges, readLcov } from '../src/lcov.mjs';

const XML = `<?xml version="1.0" encoding="UTF-8"?>
<testsuites tests="4" failures="1" errors="1" skipped="1" time="0.010">
  <testsuite name="ATest" tests="4" failures="1" errors="1" skipped="1" time="0.010">
    <testcase classname="ATest" name="ok" time="0.001"/>
    <testcase classname="ATest" name="bad" time="0.002">
      <failure message="Expected: &lt;a>, Actual: x&#10;y" type="System.AssertException">Expected: &lt;a&gt;, Actual: x
y
Class.ATest.bad: line 3, column 1</failure>
    </testcase>
    <testcase classname="ATest" name="gap" time="0.000">
      <error message="not implemented: A.b()" type="Gap">not implemented: A.b()</error>
    </testcase>
    <testcase classname="ATest" name="allowed" time="0.000">
      <skipped message="not implemented: A.b()" type="Gap">not implemented: A.b()</skipped>
    </testcase>
  </testsuite>
</testsuites>
`;

test('a JUnit file is read, with a Gap told from a failure', () => {
  const tests = readJunit(XML);
  assert.deepEqual(tests.map((t) => [t.name, t.outcome]), [['ok', 'passed'], ['bad', 'failed'], ['gap', 'gap'], ['allowed', 'allowed gap']]);
  assert.equal(tests[1].message, 'Expected: <a>, Actual: x\ny');
  assert.match(tests[1].detail, /line 3, column 1$/);
});

test('a JUnit file without tests has none', () => {
  assert.deepEqual(readJunit('<testsuites tests="0"></testsuites>'), []);
});

test('an LCOV file is read', () => {
  const text = 'TN:\nSF:a/B.cls\nDA:1,3\nDA:2,0\nDA:3,0\nDA:9,0\nLF:4\nLH:1\nend_of_record\n';
  assert.deepEqual(readLcov(text), [{ file: 'a/B.cls', lines: 4, covered: 1, uncovered: [2, 3, 9] }]);
  assert.equal(ranges([2, 3, 9]), '2-3, 9');
});
