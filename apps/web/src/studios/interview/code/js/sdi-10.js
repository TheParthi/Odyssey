// Writes a comment, then everything under it, then the next one.
export function solve(input) {
  const { requests } = input;
  const answers = [];
  const wordsOf = new Map(); // comment -> what it says
  const repliesTo = new Map([['', []]]); // comment -> its direct replies

  function write(parent, level, page) {
    for (const reply of repliesTo.get(parent)) {
      page.push('-'.repeat(level) + wordsOf.get(reply));
      write(reply, level + 1, page);
    }
  }

  for (const request of requests) {
    const { name, under, words } = request;
    wordsOf.set(name, words);
    repliesTo.set(name, []);
    repliesTo.get(under).push(name);
    const page = [];
    write('', 0, page);
    answers.push(page);
  }
  return answers;
}
