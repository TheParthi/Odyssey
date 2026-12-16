// Counts the plays, then puts the songs in order.
export function solve(input) {
  const { top, requests } = input;
  const answers = [];
  const plays = new Map(); // song -> number of plays

  for (const request of requests) {
    const { song } = request;
    plays.set(song, (plays.get(song) ?? 0) + 1);
    const songs = [...plays.keys()];
    songs.sort((a, b) => plays.get(b) - plays.get(a) || (a < b ? -1 : 1));
    answers.push(songs.slice(0, top));
  }
  return answers;
}
