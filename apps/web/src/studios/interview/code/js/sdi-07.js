// Keeps each text with the minute it runs out.
export function solve(input) {
  const { requests } = input;
  const answers = [];
  const texts = new Map(); // code -> text
  const ends = new Map(); // code -> the minute it runs out, or -1 for never

  for (const request of requests) {
    const { action, minute, value, keep } = request;
    if (action === 'save') {
      const code = `p${texts.size + 1}`;
      texts.set(code, value);
      ends.set(code, keep === 0 ? -1 : minute + keep);
      answers.push(code);
    } else {
      const end = ends.get(value);
      const there = texts.has(value) && (end === -1 || minute < end);
      answers.push(there ? texts.get(value) : 'gone');
    }
  }
  return answers;
}
