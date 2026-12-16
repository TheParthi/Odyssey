from typing import Any, List, Optional


def solve(n: int) -> int:
    total = 0
    for i in range(n + 1):
        a, b = 0, 1
        for _ in range(i):
            a, b = b, a + b
        total += a
    return total
