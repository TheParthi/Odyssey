import sys
from typing import List


def solve(prices: List[int], k: int) -> int:
    sys.setrecursionlimit(10000)
    memo = [[[-1] * (k + 1) for _ in range(2)] for _ in prices]

    def best(day: int, own: int, left: int) -> int:
        if day >= len(prices) or left == 0:
            return 0
        if memo[day][own][left] != -1:
            return memo[day][own][left]
        skip = best(day + 1, own, left)
        act = prices[day] + best(day + 1, 0, left - 1) if own == 1 else -prices[day] + best(day + 1, 1, left)
        memo[day][own][left] = max(skip, act)
        return memo[day][own][left]

    return best(0, 0, k)
