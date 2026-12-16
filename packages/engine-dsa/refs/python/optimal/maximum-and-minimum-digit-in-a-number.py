from typing import Any, List, Optional


def solve(n: int) -> List[int]:
    x = n
    lo = hi = x % 10
    x //= 10
    while x > 0:
        d = x % 10
        if d < lo:
            lo = d
        if d > hi:
            hi = d
        x //= 10
    return [lo, hi]
