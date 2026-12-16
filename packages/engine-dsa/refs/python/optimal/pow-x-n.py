from typing import Any, List, Optional

def solve(x: float, n: int) -> float:
    base = x
    k = n
    if k < 0:
        base = 1 / base
        k = -k
    result = 1.0
    while k > 0:
        if k % 2 == 1:
            result *= base
        base *= base
        k //= 2
    return result
