// Looks only in the person's map square and the eight around it.
export function solve(input) {
  const { square, places, requests } = input;
  const answers = [];
  const inSquare = new Map(); // "2,0" -> the places in that square
  for (const place of places) {
    const key = `${Math.floor(place.x / square)},${Math.floor(place.y / square)}`;
    if (!inSquare.has(key)) inSquare.set(key, []);
    inSquare.get(key).push(place);
  }

  for (const request of requests) {
    const { x, y, far } = request;
    const column = Math.floor(x / square);
    const row = Math.floor(y / square);
    const near = [];
    for (let c = column - 1; c <= column + 1; c++) {
      for (let r = row - 1; r <= row + 1; r++) {
        for (const place of inSquare.get(`${c},${r}`) ?? []) {
          const way = (place.x - x) ** 2 + (place.y - y) ** 2;
          if (way <= far * far) near.push({ name: place.name, way });
        }
      }
    }
    near.sort((a, b) => a.way - b.way || (a.name < b.name ? -1 : 1));
    answers.push(near.map((place) => place.name));
  }
  return answers;
}
