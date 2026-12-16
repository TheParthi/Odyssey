import sys
from typing import List


def solve(weights: List[int], values: List[int], capacity: int) -> int:
    sys.setrecursionlimit(10000)
    memo = [[-1] * (capacity + 1) for _ in weights]

    def best(i: int, w: int) -> int:
        if i < 0:
            return 0
        if memo[i][w] != -1:
            return memo[i][w]
        memo[i][w] = max(best(i - 1, w), values[i] + best(i - 1, w - weights[i]) if weights[i] <= w else 0)
        return memo[i][w]

    return best(len(weights) - 1, capacity)
