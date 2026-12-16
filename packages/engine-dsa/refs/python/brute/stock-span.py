from typing import Any, List, Optional

def solve(prices: List[int]) -> List[int]:
    span = []
    for i in range(len(prices)):
        days, j = 1, i - 1
        while j >= 0 and prices[j] <= prices[i]:
            days += 1
            j -= 1
        span.append(days)
    return span
