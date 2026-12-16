import sys
from typing import List


def solve(costs: List[List[int]]) -> int:
    sys.setrecursionlimit(10000)
    n = len(costs)
    memo = [[-1] * 4 for _ in range(n)]

    def paint(i, prev):
        if i == n:
            return 0
        if memo[i][prev + 1] != -1:
            return memo[i][prev + 1]
        best = float('inf')
        for c in range(3):
            if c != prev:
                best = min(best, costs[i][c] + paint(i + 1, c))
        memo[i][prev + 1] = best
        return best

    return paint(0, -1)
