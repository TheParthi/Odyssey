import sys
from typing import List


def solve(costs: List[List[int]]) -> int:
    sys.setrecursionlimit(10000)
    k = len(costs[0])
    memo = [[-1] * (k + 1) for _ in costs]

    def paint(i: int, prev: int):
        if i == len(costs):
            return 0
        if memo[i][prev + 1] != -1:
            return memo[i][prev + 1]
        best = float('inf')
        for c in range(k):
            if c != prev:
                best = min(best, costs[i][c] + paint(i + 1, c))
        memo[i][prev + 1] = best
        return best

    return paint(0, -1)
