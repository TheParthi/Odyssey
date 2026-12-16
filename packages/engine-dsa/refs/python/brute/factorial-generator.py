from typing import Any, List, Optional


def solve(n: int) -> List[int]:
    def factorials(n):
        if n == 0:
            yield 1
        for k in range(1, n + 1):
            f = 1
            for m in range(2, k + 1):
                f *= m
            yield f

    out = []
    for value in factorials(n):
        out.append(value)
    return out
