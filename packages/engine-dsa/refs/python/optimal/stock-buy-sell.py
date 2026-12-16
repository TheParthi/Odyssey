from typing import List


def solve(prices: List[int]) -> int:
    min_price, best = prices[0], 0
    for p in prices[1:]:
        best = max(best, p - min_price)
        min_price = min(min_price, p)
    return best
