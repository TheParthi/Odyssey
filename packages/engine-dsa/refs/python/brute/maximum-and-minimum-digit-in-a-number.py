from typing import Any, List, Optional


def solve(n: int) -> List[int]:
    text = str(n)
    lo = -1
    hi = -1
    for d in range(10):
        if str(d) in text:
            if lo == -1:
                lo = d
            hi = d
    return [lo, hi]
