import assert from 'node:assert/strict';
import { test } from 'node:test';
import { splitArgs, testArgs } from '../src/args.mjs';

test('words are split on spaces and line breaks', () => {
  assert.deepEqual(splitArgs('  --all\n--jobs  4\n'), ['--all', '--jobs', '4']);
  assert.deepEqual(splitArgs(''), []);
});

test('quotes group words, and an empty pair is an empty word', () => {
  assert.deepEqual(splitArgs(`--seed "my data" --x='a "b"' ""`), ['--seed', 'my data', '--x=a "b"', '']);
});

test('nothing is expanded', () => {
  assert.deepEqual(splitArgs('$(id) `id` ; $HOME a\\b *'), ['$(id)', '`id`', ';', '$HOME', 'a\\b', '*']);
});

test('an open quote is an error', () => {
  assert.throws(() => splitArgs('--seed "my data'), /not closed/);
});

test("the Action's own flags are refused", () => {
  assert.throws(() => testArgs('--all --junit x.xml'), /--junit/);
  assert.throws(() => testArgs('--all --lcov=x.info'), /--lcov/);
});
