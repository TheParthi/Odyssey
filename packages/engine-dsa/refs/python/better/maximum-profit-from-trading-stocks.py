import sys
from typing import List


def solve(present: List[int], future: List[int], budget: int) -> int:
    sys.setrecursionlimit(10000)
    n = len(present)
    memo = [[-1] * (budget + 1) for _ in range(n)]

    def pick(i, left):
        if i == n:
            return 0
        if memo[i][left] != -1:
            return memo[i][left]
        best = pick(i + 1, left)
        if present[i] <= left:
            best = max(best, future[i] - present[i] + pick(i + 1, left - present[i]))
        memo[i][left] = best
        return best

    return pick(0, budget)
