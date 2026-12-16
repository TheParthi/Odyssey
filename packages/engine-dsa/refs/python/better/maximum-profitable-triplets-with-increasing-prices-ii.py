from typing import Any, List, Optional


def solve(prices: List[int], profits: List[int]) -> int:
    n = len(prices)
    answer = -1
    for j in range(n):
        left = 0
        right = 0
        for i in range(j):
            if prices[i] < prices[j]:
                left = max(left, profits[i])
        for k in range(j + 1, n):
            if prices[k] > prices[j]:
                right = max(right, profits[k])
        if left > 0 and right > 0:
            answer = max(answer, left + profits[j] + right)
    return answer
