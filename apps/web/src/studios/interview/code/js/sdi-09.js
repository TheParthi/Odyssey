// Writes the best words under every beginning before anyone asks.
export function solve(input) {
  const { show, words, requests } = input;
  const answers = [];
  const best = new Map(); // beginning -> its best words
  const ordered = [...words].sort((a, b) => b.times - a.times || (a.word < b.word ? -1 : 1));
  for (const { word } of ordered) {
    for (let end = 1; end <= word.length; end++) {
      const beginning = word.slice(0, end);
      if (!best.has(beginning)) best.set(beginning, []);
      const list = best.get(beginning);
      if (list.length < show) list.push(word);
    }
  }

  for (const request of requests) {
    const { typed } = request;
    answers.push(best.get(typed) ?? []);
  }
  return answers;
}
