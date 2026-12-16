// Looks at every free driver and keeps the nearest.
export function solve(input) {
  const { requests } = input;
  const answers = [];
  const placeOf = new Map(); // driver -> where they are
  const busy = new Set(); // drivers on a trip

  for (const request of requests) {
    const { action, who, x, y } = request;
    if (action !== 'ride') {
      placeOf.set(who, { x, y });
      if (action === 'done') busy.delete(who);
      answers.push('noted');
      continue;
    }
    let best = 'nobody';
    let shortest = Infinity;
    for (const [driver, place] of placeOf) {
      if (busy.has(driver)) continue;
      const way = Math.abs(place.x - x) + Math.abs(place.y - y);
      if (way < shortest || (way === shortest && driver < best)) {
        best = driver;
        shortest = way;
      }
    }
    if (best !== 'nobody') busy.add(best);
    answers.push(best);
  }
  return answers;
}
