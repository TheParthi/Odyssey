// The closest box that has the film and a free place.
export function solve(input) {
  const { boxes, requests } = input;
  const answers = [];
  const nearest = [...boxes].sort((a, b) => a.far - b.far);
  const free = new Map(); // box -> places left
  for (const box of boxes) free.set(box.name, box.room);
  const watching = new Map(); // person -> the box they watch from

  for (const request of requests) {
    const { action, who, film } = request;
    let from = 'main store';
    if (action === 'play') {
      for (const box of nearest) {
        if (box.films.includes(film) && free.get(box.name) > 0) {
          from = box.name;
          break;
        }
      }
      if (from !== 'main store') free.set(from, free.get(from) - 1);
      watching.set(who, from);
    } else {
      from = watching.get(who);
      watching.delete(who);
      if (from !== 'main store') free.set(from, free.get(from) + 1);
    }
    answers.push(from);
  }
  return answers;
}
