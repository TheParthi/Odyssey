// Cuts a file into blocks and sends only those never sent before.
export function solve(input) {
  const { size, requests } = input;
  const answers = [];
  const sent = new Set(); // every block that was ever sent

  for (const request of requests) {
    const { content } = request;
    const send = [];
    for (let from = 0; from < content.length; from += size) {
      const block = content.slice(from, from + size);
      if (!sent.has(block)) {
        sent.add(block);
        send.push(block);
      }
    }
    answers.push(send);
  }
  return answers;
}
