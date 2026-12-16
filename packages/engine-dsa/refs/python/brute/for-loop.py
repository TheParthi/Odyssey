from typing import Any, List, Optional

def solve(low: int, high: int) -> int:
    total = 0
    for i in range(low, high + 1):
        total += i
    return total
