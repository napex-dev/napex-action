// The job summary, made from what the JUnit and LCOV files hold. Text from the project is shown as text, never as markup.

import { ranges } from './lcov.mjs';

// GitHub drops a step's summary over 1 MiB, so each list and each text has a limit.
const MOST_ROWS = 50;
const MOST_TEXT = 2000;
const MOST_CELL = 300;

const cut = (text, most) => (text.length > most ? `${text.slice(0, most)}…` : text);

/** Every character that Markdown or HTML may read as markup, as a reference. */
const plain = (text) => text.replace(/[&<>|*_`[\]\\~$#]/g, (c) => `&#${c.codePointAt(0)};`);
const cell = (text) => `<code>${plain(cut(text.replace(/\s+/g, ' '), MOST_CELL))}</code>`;
const block = (text) => `<pre>${plain(cut(text, MOST_TEXT))}</pre>`;

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const percent = (covered, lines) => `${(Math.floor((covered / lines) * 1000) / 10).toFixed(1)}%`;
const more = (all, shown) => (all.length > shown.length ? [`…and ${all.length - shown.length} more, in the report files.`, ''] : []);
const methodOf = (t) => (t.className === t.name ? t.name : `${t.className}.${t.name}`);

function failureLines(failed) {
  if (!failed.length) return [];
  const shown = failed.slice(0, MOST_ROWS);
  return ['### Failures', '', ...shown.flatMap((t) => [`**${cell(methodOf(t))}**`, '', block(t.detail), '']), ...more(failed, shown)];
}

/** Gaps by the missing feature, the one that stops the most methods first. */
function gapLines(gaps) {
  if (!gaps.length) return [];
  const byFeature = new Map();
  for (const t of gaps) {
    // The message is `not implemented: <feature> (<file>:<line>:<column>)`.
    const feature = t.message.replace(/^not implemented: /, '').replace(/ \([^()]*:\d+(:\d+)?\)$/, '');
    byFeature.set(feature, [...(byFeature.get(feature) ?? []), methodOf(t)]);
  }
  const features = [...byFeature].sort((a, b) => b[1].length - a[1].length);
  const shown = features.slice(0, MOST_ROWS);
  return [
    '### Gaps',
    '',
    'Napex cannot run these features yet, so the methods that use them stopped. They say nothing about your code.',
    '',
    '| Feature | Methods stopped | For example |',
    '| --- | ---: | --- |',
    ...shown.map(([feature, methods]) => `| ${cell(feature)} | ${methods.length} | ${cell(methods[0])} |`),
    '',
    ...more(features, shown),
  ];
}

function coverageLines(files) {
  if (!files.length) return [];
  const sorted = [...files].sort((a, b) => a.covered / a.lines - b.covered / b.lines || a.file.localeCompare(b.file));
  const shown = sorted.slice(0, MOST_ROWS);
  return [
    `<details><summary>Coverage of ${plural(files.length, 'file')}, the lowest first</summary>`,
    '',
    '| File | Coverage | Lines | Lines not run |',
    '| --- | ---: | ---: | --- |',
    ...shown.map((f) => `| ${cell(f.file)} | ${percent(f.covered, f.lines)} | ${f.covered}/${f.lines} | ${cut(ranges(f.uncovered), MOST_CELL)} |`),
    '',
    ...more(sorted, shown),
    '</details>',
    '',
  ];
}

/** Why a run failed, in one sentence; undefined when it passed. */
export function reasonOf({ exitCode, tests, files }) {
  if (exitCode === 0) return undefined;
  if (!tests) return 'Napex did not run the tests. The log of this step says why.';
  const failed = tests.filter((t) => t.outcome === 'failed').length;
  const gaps = tests.filter((t) => t.outcome === 'gap').length;
  if (failed) return `${plural(failed, 'test')} failed${gaps ? ` and ${plural(gaps, 'test')} stopped at a Gap` : ''}.`;
  if (!tests.length) return 'No test classes were found.';
  if (gaps) return `${plural(gaps, 'test')} stopped at a Gap. To let Gaps pass, add --allow-gaps to the input 'args'.`;
  return `No test failed, but the run did${files ? ': the coverage may be under --min-coverage' : ''}. The log of this step says why.`;
}

/** `tests` and `files` are undefined when Napex did not write that file. */
export function summaryOf({ exitCode, tests, files }) {
  const reason = reasonOf({ exitCode, tests, files });
  const lines = [`## ${exitCode === 0 ? '✅ Apex tests passed' : '❌ Apex tests failed'}`, ''];
  if (reason) lines.push(plain(reason), '');
  if (tests) {
    const of = (...outcomes) => tests.filter((t) => outcomes.includes(t.outcome));
    const gaps = of('gap', 'allowed gap');
    const measured = (files ?? []).filter((f) => f.lines);
    const total = (key) => measured.reduce((n, f) => n + f[key], 0);
    const coverage = measured.length ? percent(total('covered'), total('lines')) : '–';
    lines.push('| Passed | Failed | Gaps | Coverage |', '| ---: | ---: | ---: | ---: |', `| ${of('passed').length} | ${of('failed').length} | ${gaps.length} | ${coverage} |`, '');
    lines.push(...failureLines(of('failed')), ...gapLines(gaps), ...coverageLines(measured));
  }
  return `${lines.join('\n')}\n`;
}
