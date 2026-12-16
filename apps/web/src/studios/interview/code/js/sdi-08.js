// Rings once for each busy time that lasts too long.
export function solve(input) {
  const { above, minutes, requests } = input;
  const answers = [];
  const since = new Map(); // computer -> when its busy time began
  const told = new Set(); // computers Ana already knows about

  for (const request of requests) {
    const { computer, minute, busy } = request;
    if (busy <= above) {
      since.delete(computer);
      told.delete(computer);
      answers.push('fine');
      continue;
    }
    if (!since.has(computer)) since.set(computer, minute);
    const lasted = minute - since.get(computer);
    if (lasted < minutes) {
      answers.push('watch');
    } else if (told.has(computer)) {
      answers.push('told');
    } else {
      told.add(computer);
      answers.push('alarm');
    }
  }
  return answers;
}
