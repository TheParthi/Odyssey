from typing import List


def solve(prices: List[int]) -> int:
    free1 = free2 = own1 = 0
    for day in range(len(prices) - 1, -1, -1):
        free = max(free1, -prices[day] + own1)
        own = max(own1, prices[day] + free2)
        free2, free1, own1 = free1, free, own
    return free1
