from typing import List


def solve(prices: List[int]) -> int:
    sum_by_key = {}
    best = 0
    for i, p in enumerate(prices):
        total = sum_by_key.get(p - i, 0) + p
        sum_by_key[p - i] = total
        best = max(best, total)
    return best
