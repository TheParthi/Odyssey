import sys
from typing import List


def solve(prices: List[int], k: int) -> int:
    sys.setrecursionlimit(10000)

    def best(day: int, own: int, left: int) -> int:
        if day >= len(prices) or left == 0:
            return 0
        skip = best(day + 1, own, left)
        if own == 1:
            return max(skip, prices[day] + best(day + 1, 0, left - 1))
        return max(skip, -prices[day] + best(day + 1, 1, left))

    return best(0, 0, k)
