from typing import Any, List, Optional

def solve(n: int) -> int:
    x = n + 1
    acc = -1
    while acc != 0:
        x -= 1
        acc = x
        for j in range(x + 1, n + 1):
            acc &= j
    return x
