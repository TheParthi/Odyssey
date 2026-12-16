from typing import List


def solve(start: List[int], end: List[int]) -> int:
    n = len(start)
    best = 0
    for mask in range(1, 1 << n):
        picked = sorted((i for i in range(n) if (mask >> i) & 1), key=lambda i: start[i])
        if all(start[picked[k]] > end[picked[k - 1]] for k in range(1, len(picked))):
            best = max(best, len(picked))
    return best
