// Delivers at once, or keeps the message until the phone is back.
export function solve(input) {
  const { requests } = input;
  const answers = [];
  const online = new Set(); // people whose phone is on
  const waiting = new Map(); // person -> messages kept for them

  for (const request of requests) {
    const { action, who, to, words } = request;
    let arrived = [];
    if (action === 'on') {
      online.add(who);
      arrived = waiting.get(who) ?? [];
      waiting.delete(who);
    } else if (action === 'off') {
      online.delete(who);
    } else {
      const message = `${who}: ${words}`;
      if (online.has(to)) arrived = [message];
      else waiting.set(to, [...(waiting.get(to) ?? []), message]);
    }
    answers.push(arrived);
  }
  return answers;
}
