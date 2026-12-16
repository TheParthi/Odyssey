// Puts a new post on the home page of every follower at once.
export function solve(input) {
  const { show, follows, requests } = input;
  const answers = [];
  const fansOf = new Map(); // person -> the people who follow them
  const home = new Map(); // person -> the lines on their home page
  for (const { fan, star } of follows) {
    if (!fansOf.has(star)) fansOf.set(star, []);
    fansOf.get(star).push(fan);
  }

  for (const request of requests) {
    const { action, who, words } = request;
    if (action === 'post') {
      const fans = fansOf.get(who) ?? [];
      for (const fan of fans) {
        const page = [`${who}: ${words}`, ...(home.get(fan) ?? [])];
        home.set(fan, page.slice(0, show));
      }
      answers.push(fans);
    } else {
      answers.push(home.get(who) ?? []);
    }
  }
  return answers;
}
