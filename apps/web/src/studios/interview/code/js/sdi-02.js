// Every failed try costs one wait, and the waits grow.
export function solve(input) {
  const { firstWait, longestWait, tries, requests } = input;
  const answers = [];

  for (const request of requests) {
    const { second, fails } = request;
    if (fails >= tries) {
      answers.push(-1);
      continue;
    }
    let time = second;
    let wait = firstWait;
    for (let failed = 1; failed <= fails; failed++) {
      time += wait;
      wait = Math.min(wait * 2, longestWait);
    }
    answers.push(time);
  }
  return answers;
}
