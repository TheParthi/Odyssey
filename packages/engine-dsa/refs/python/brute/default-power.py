from typing import Any, List, Optional

def solve(n: int, exp: int) -> int:
    def power(base, e=2):
        result = 1
        for _ in range(e):
            result *= base
        return result

    if exp == -1:
        return power(n)
    return power(n, exp)
