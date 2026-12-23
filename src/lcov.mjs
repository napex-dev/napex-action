// Reads the LCOV file that `napex test --lcov` writes: the lines of each file, and which of them no test ran.

export function readLcov(text) {
  const files = [];
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('SF:')) files.push({ file: line.slice(3), lines: 0, covered: 0, uncovered: [] });
    const hit = /^DA:(\d+),(\d+)/.exec(line);
    if (!hit) continue;
    const file = files.at(-1);
    file.lines++;
    if (Number(hit[2])) file.covered++;
    else file.uncovered.push(Number(hit[1]));
  }
  return files;
}

/** [1, 2, 3, 7] as '1-3, 7'. */
export function ranges(lines) {
  const found = [];
  for (const line of lines) {
    const last = found.at(-1);
    if (last && last[1] === line - 1) last[1] = line;
    else found.push([line, line]);
  }
  return found.map(([from, to]) => (from === to ? `${from}` : `${from}-${to}`)).join(', ');
}
