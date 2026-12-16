from typing import Any, List, Optional

def solve(n: int) -> int:
    a, b, total = 0, 1, 0
    for _ in range(n + 1):
        total += a
        a, b = b, a + b
    return total
