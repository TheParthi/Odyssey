from typing import Any, List, Optional


def solve(prices: List[int], profits: List[int]) -> int:
    n = len(prices)
    answer = -1
    for i in range(n):
        for j in range(i + 1, n):
            if prices[i] >= prices[j]:
                continue
            for k in range(j + 1, n):
                if prices[j] < prices[k]:
                    answer = max(answer, profits[i] + profits[j] + profits[k])
    return answer
