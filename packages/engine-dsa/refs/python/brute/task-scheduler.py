from typing import Any, List, Optional

def solve(tasks: List[str], n: int) -> int:
    count = {}
    ready = {}
    for c in tasks:
        count[c] = count.get(c, 0) + 1
    left, time = len(tasks), 0
    while left > 0:
        pick = None
        for c in count:
            if count[c] > 0 and ready.get(c, 0) <= time:
                if pick is None or count[c] > count[pick]:
                    pick = c
        if pick is not None:
            count[pick] -= 1
            ready[pick] = time + n + 1
            left -= 1
        time += 1
    return time
