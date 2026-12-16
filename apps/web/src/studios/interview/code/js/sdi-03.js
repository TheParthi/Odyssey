// Moves a person's place past the letters they had not seen yet.
export function solve(input) {
  const { start, requests } = input;
  const answers = [];
  let text = start;
  const changes = []; // where each change really went in, and its length

  for (const request of requests) {
    const { seen, place, add } = request;
    let spot = place;
    for (const change of changes.slice(seen)) {
      if (change.spot <= spot) spot += change.length;
    }
    text = text.slice(0, spot) + add + text.slice(spot);
    changes.push({ spot, length: add.length });
    answers.push(text);
  }
  return answers;
}
