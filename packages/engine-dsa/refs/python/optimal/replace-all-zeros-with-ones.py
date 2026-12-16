from typing import Any, List, Optional

def solve(n: int) -> int:
    rest, place, result = n, 1, 0
    while rest > 0:
        d = rest % 10
        if d == 0:
            d = 1
        result += d * place
        place *= 10
        rest //= 10
    return result
