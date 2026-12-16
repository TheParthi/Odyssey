from typing import Any, List, Optional

def solve(n: int) -> List[int]:
    def factorials(n):
        f = 1
        if n == 0:
            yield f
        for k in range(1, n + 1):
            f *= k
            yield f
    return list(factorials(n))
