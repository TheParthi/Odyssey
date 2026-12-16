from typing import Any, List, Optional


def solve(workers: List[int], tasks: List[List[int]]) -> int:
    used = [False] * len(tasks)
    total = 0
    for w in workers:
        pick = -1
        for t in range(len(tasks)):
            if not used[t] and tasks[t][0] == w and (pick == -1 or tasks[t][1] > tasks[pick][1]):
                pick = t
        if pick != -1:
            used[pick] = True
            total += tasks[pick][1]
    extra = 0
    for t in range(len(tasks)):
        if not used[t] and tasks[t][1] > extra:
            extra = tasks[t][1]
    return total + extra
