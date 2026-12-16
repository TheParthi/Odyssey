// A hold counts only until its minute has come.
export function solve(input) {
  const { keep, requests } = input;
  const answers = [];
  const holds = new Map(); // seat -> who holds it, and until when
  const sold = new Set(); // seats that are paid

  for (const request of requests) {
    const { action, minute, who, seat } = request;
    const hold = holds.get(seat);
    const counts = hold !== undefined && minute < hold.until;
    if (action === 'hold') {
      if (sold.has(seat) || counts) {
        answers.push('taken');
      } else {
        holds.set(seat, { who, until: minute + keep });
        answers.push('held');
      }
    } else if (counts && hold.who === who) {
      sold.add(seat);
      holds.delete(seat);
      answers.push('sold');
    } else {
      answers.push('too late');
    }
  }
  return answers;
}
