from typing import Any, List, Optional

def solve(points: List[List[int]]) -> int:
    prev = [0, 0, 0, 0]
    for day in points:
        cur = [0, 0, 0, 0]
        for last in range(4):
            for task in range(3):
                if task != last:
                    cur[last] = max(cur[last], day[task] + prev[task])
        prev = cur
    return prev[3]
