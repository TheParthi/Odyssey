import sys
from typing import List


def solve(lane1: List[int], lane2: List[int]) -> int:
    sys.setrecursionlimit(1000000)
    n = len(lane1)
    memo = [[[None] * 3 for _ in range(2)] for _ in range(n)]

    def ride(i, lane, k):
        if memo[i][lane][k] is not None:
            return memo[i][lane][k]
        v = lane1[i] if lane == 0 else lane2[i]
        if i == n - 1:
            return v
        go = max(0, ride(i + 1, lane, k))
        if k > 0:
            go = max(go, ride(i + 1, 1 - lane, k - 1))
        memo[i][lane][k] = v + go
        return v + go

    best = float('-inf')
    for s in range(n - 1, -1, -1):
        best = max(best, ride(s, 0, 2), ride(s, 1, 1))
    return best
