import sys
from typing import List


def solve(prices: List[int], fee: int) -> int:
    sys.setrecursionlimit(10000)
    memo = [[-1, -1] for _ in prices]

    def best(day: int, own: int) -> int:
        if day >= len(prices):
            return 0
        if memo[day][own] != -1:
            return memo[day][own]
        skip = best(day + 1, own)
        act = prices[day] - fee + best(day + 1, 0) if own == 1 else -prices[day] + best(day + 1, 1)
        memo[day][own] = max(skip, act)
        return memo[day][own]

    return best(0, 0)
