from typing import List


def solve(tasks: List[List[int]]) -> int:
    best = None
    for l in range(len(tasks)):
        time = 0
        total = 0
        for r in range(l, len(tasks)):
            time += tasks[r][0]
            total += tasks[r][1] - time
            if best is None or total > best:
                best = total
    return best
