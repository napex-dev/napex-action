// The `args` input as a list of words. No shell reads it, so nothing in it is expanded or run.

/** The Action names these files itself, and its outputs say where they are. */
const OWN_FLAGS = ['--junit', '--lcov'];

/** Splits on spaces and line breaks. Quotes group words; a backslash is a plain character, as in a Windows path. */
export function splitArgs(text) {
  const words = [];
  let word;
  let quote;
  for (const c of text) {
    if (quote) {
      if (c === quote) quote = undefined;
      else word += c;
    } else if (c === '"' || c === "'") {
      quote = c;
      word ??= '';
    } else if (/\s/.test(c)) {
      if (word !== undefined) words.push(word);
      word = undefined;
    } else {
      word = (word ?? '') + c;
    }
  }
  if (quote) throw new Error(`The input 'args' has a ${quote} that is not closed.`);
  if (word !== undefined) words.push(word);
  return words;
}

export function testArgs(text) {
  const words = splitArgs(text);
  const own = OWN_FLAGS.find((flag) => words.some((w) => w === flag || w.startsWith(`${flag}=`)));
  if (own) throw new Error(`Leave ${own} out of the input 'args': the Action adds it, and its output '${own.slice(2)}' is the path of the file.`);
  return words;
}
