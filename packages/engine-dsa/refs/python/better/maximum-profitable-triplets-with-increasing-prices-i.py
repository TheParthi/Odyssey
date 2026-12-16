from typing import Any, List, Optional


def solve(prices: List[int], profits: List[int]) -> int:
    n = len(prices)
    best = -1
    for j in range(1, n - 1):
        left_max = 0
        right_max = 0
        for i in range(j):
            if prices[i] < prices[j]:
                left_max = max(left_max, profits[i])
        for k in range(j + 1, n):
            if prices[k] > prices[j]:
                right_max = max(right_max, profits[k])
        if left_max > 0 and right_max > 0:
            best = max(best, left_max + profits[j] + right_max)
    return best
