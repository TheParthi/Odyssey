from typing import Any, List, Optional


def solve(prices: List[int]) -> int:
    best = 0
    n = len(prices)
    for i in range(n):
        last = i
        score = prices[i]
        for j in range(i + 1, n):
            if prices[j] - prices[last] == j - last:
                score += prices[j]
                last = j
        best = max(best, score)
    return best
