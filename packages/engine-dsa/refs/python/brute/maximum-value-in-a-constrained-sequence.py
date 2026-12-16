from typing import List


def solve(n: int, restrictions: List[List[int]], diff: List[int]) -> int:
    caps = [[0, 0]] + [list(r) for r in restrictions]
    best = 0
    for i in range(n):
        high = None
        for idx, max_val in caps:
            reach = max_val
            for s in range(min(idx, i), max(idx, i)):
                reach += diff[s]
            high = reach if high is None else min(high, reach)
        best = max(best, high)
    return best
