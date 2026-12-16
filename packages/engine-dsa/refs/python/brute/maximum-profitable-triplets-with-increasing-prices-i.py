from typing import Any, List, Optional


def solve(prices: List[int], profits: List[int]) -> int:
    n = len(prices)
    best = -1
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                if prices[i] < prices[j] < prices[k]:
                    best = max(best, profits[i] + profits[j] + profits[k])
    return best
