import sys
from typing import List


def solve(prob: List[float], target: int) -> float:
    sys.setrecursionlimit(10000)
    n = len(prob)
    memo = [[-1.0] * (n + 1) for _ in range(n)]

    def toss(i, heads):
        if i == n:
            return 1.0 if heads == target else 0.0
        if memo[i][heads] != -1:
            return memo[i][heads]
        memo[i][heads] = prob[i] * toss(i + 1, heads + 1) + (1 - prob[i]) * toss(i + 1, heads)
        return memo[i][heads]

    return toss(0, 0)
