// Works out the new tokens only when a customer asks.
export function solve(input) {
  const { most, every, requests } = input;
  const answers = [];
  const tokens = new Map(); // customer -> tokens left
  const looked = new Map(); // customer -> the second we last looked

  for (const request of requests) {
    const { who, second } = request;
    let left = most;
    if (tokens.has(who)) {
      const given = Math.floor(second / every) - Math.floor(looked.get(who) / every);
      left = Math.min(most, tokens.get(who) + given);
    }
    const allowed = left > 0;
    if (allowed) left -= 1;
    tokens.set(who, left);
    looked.set(who, second);
    answers.push(allowed);
  }
  return answers;
}
