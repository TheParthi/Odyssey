from typing import List


def solve(prices: List[int], fee: int) -> int:
    free = 0
    own = 0
    for day in range(len(prices) - 1, -1, -1):
        new_free = max(free, -prices[day] + own)
        new_own = max(own, prices[day] - fee + free)
        free, own = new_free, new_own
    return free
