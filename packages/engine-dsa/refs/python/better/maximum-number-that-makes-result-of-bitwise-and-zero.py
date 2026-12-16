from typing import Any, List, Optional

def solve(n: int) -> int:
    x = n
    acc = n
    while acc != 0:
        x -= 1
        acc &= x
    return x
