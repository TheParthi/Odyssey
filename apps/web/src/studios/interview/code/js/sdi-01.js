// Turns a number into letters, then finds the long address again.
export function solve(input) {
  const { letters, first, requests } = input;
  const answers = [];
  const addressOf = new Map(); // code -> long address
  const codeOf = new Map(); // long address -> code
  let next = first;

  for (const request of requests) {
    const { action, value } = request;
    if (action === 'open') {
      answers.push(addressOf.has(value) ? addressOf.get(value) : 'not found');
    } else if (codeOf.has(value)) {
      answers.push(codeOf.get(value));
    } else {
      let left = next;
      let code = '';
      do {
        code = letters[left % 62] + code;
        left = Math.floor(left / 62);
      } while (left > 0);
      next += 1;
      addressOf.set(code, value);
      codeOf.set(value, code);
      answers.push(code);
    }
  }
  return answers;
}
