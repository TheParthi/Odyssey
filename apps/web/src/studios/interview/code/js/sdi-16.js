// Always goes on from the place that is quickest to reach.
export function solve(input) {
  const { roads, requests } = input;
  const answers = [];
  const from = new Map(); // place -> the roads that leave it
  for (const { a, b, minutes } of roads) {
    if (!from.has(a)) from.set(a, []);
    if (!from.has(b)) from.set(b, []);
    from.get(a).push({ to: b, minutes });
    from.get(b).push({ to: a, minutes });
  }

  for (const request of requests) {
    const { start, finish } = request;
    const time = new Map([[start, 0]]); // the best time known for each place
    const finished = new Set();
    let answer = -1;
    while (answer === -1) {
      let place = null;
      for (const [name, minutes] of time) {
        if (!finished.has(name) && (place === null || minutes < time.get(place))) place = name;
      }
      if (place === null) break;
      if (place === finish) answer = time.get(place);
      finished.add(place);
      for (const road of from.get(place) ?? []) {
        const arrive = time.get(place) + road.minutes;
        if (!time.has(road.to) || arrive < time.get(road.to)) time.set(road.to, arrive);
      }
    }
    answers.push(answer);
  }
  return answers;
}
