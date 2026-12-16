from typing import Any, List, Optional

def solve(N: int) -> int:
    total = 0
    for i in range(1, N + 1):
        total += i
    return total
