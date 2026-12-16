// Goes down at once, and up one size at a time.
export function solve(input) {
  const { sizes, requests } = input;
  const answers = [];
  let at = 0; // the place of the size we are at

  for (const request of requests) {
    const { speed } = request;
    let fits = 0;
    while (fits + 1 < sizes.length && sizes[fits + 1].needs <= speed) fits += 1;
    if (fits < at) at = fits;
    else if (fits > at) at += 1;
    answers.push(sizes[at].name);
  }
  return answers;
}
