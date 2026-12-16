from typing import Any, List, Optional


def solve(daysLate: List[int]) -> int:
    total = 0
    for d in daysLate:
        rate = 3
        if d == 1:
            rate = 1
        elif d <= 5:
            rate = 2
        for _ in range(1, d + 1):
            total += rate
    return total
