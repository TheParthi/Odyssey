from typing import Any, List, Optional

def solve(a: float, b: float, c: float) -> float:
    best = a
    if b > best:
        best = b
    if c > best:
        best = c
    return best
