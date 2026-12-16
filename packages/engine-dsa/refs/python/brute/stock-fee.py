import sys
from typing import List


def solve(prices: List[int], fee: int) -> int:
    sys.setrecursionlimit(10000)

    def best(day: int, own: int) -> int:
        if day >= len(prices):
            return 0
        skip = best(day + 1, own)
        if own == 1:
            return max(skip, prices[day] - fee + best(day + 1, 0))
        return max(skip, -prices[day] + best(day + 1, 1))

    return best(0, 0)
