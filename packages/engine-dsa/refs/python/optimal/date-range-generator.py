from datetime import date, timedelta
from typing import List


def solve(start: str, end: str, step: int) -> List[str]:
    t = date.fromisoformat(start)
    last = date.fromisoformat(end)
    out = []
    while t <= last:
        out.append(t.isoformat())
        t += timedelta(days=step)
    return out
