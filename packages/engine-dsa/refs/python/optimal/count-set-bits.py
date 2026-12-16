from typing import Any, List, Optional


def solve(n: int) -> int:
    n &= 0xFFFFFFFF
    count = 0
    while n:
        n &= n - 1
        count += 1
    return count
