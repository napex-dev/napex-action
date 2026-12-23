// Reads the JUnit file that `napex test --junit` writes. It reads that file's shape, not all of XML.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

const decoded = (text) =>
  text.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (whole, dec, hex, name) => {
    if (name) return ENTITIES[name] ?? whole;
    return String.fromCodePoint(dec ? Number(dec) : parseInt(hex, 16));
  });

const attributesOf = (text) => Object.fromEntries([...text.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, name, value]) => [name, decoded(value)]));

// Attribute values never hold a raw < or ", but they may hold a >.
const ATTRIBUTES = String.raw`((?:\s+[\w-]+="[^"]*")*)\s*`;
const TESTCASE = new RegExp(`<testcase${ATTRIBUTES}(?:/>|>([\\s\\S]*?)</testcase>)`, 'g');
const PROBLEM = new RegExp(`<(failure|error|skipped)${ATTRIBUTES}(?:/>|>([\\s\\S]*?)</\\1>)`);

/**
 * One entry per test method, or per class that has no methods to show.
 * `outcome` is 'passed', 'failed', 'gap' or 'allowed gap': a Gap is an `error` or, with --allow-gaps, `skipped`.
 */
export function readJunit(xml) {
  return [...xml.matchAll(TESTCASE)].map(([, attributes, body]) => {
    const { classname, name, time } = attributesOf(attributes);
    const test = { className: classname, name, seconds: Number(time) || 0, outcome: 'passed' };
    const problem = body && PROBLEM.exec(body);
    if (!problem) return test;
    const { message = '', type } = attributesOf(problem[2]);
    const outcome = type !== 'Gap' ? 'failed' : problem[1] === 'skipped' ? 'allowed gap' : 'gap';
    return { ...test, outcome, message, detail: decoded(problem[3] ?? '') || message };
  });
}
