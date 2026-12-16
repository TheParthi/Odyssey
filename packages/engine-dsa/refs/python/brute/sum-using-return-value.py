from typing import Any, List, Optional

def solve(a: int, b: int) -> int:
    def add(x, y):
        total = x
        step = -1 if y < 0 else 1
        for _ in range(abs(y)):
            total += step
        return total

    result = add(a, b)
    return result
