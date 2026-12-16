from typing import Any, List, Optional


def solve(n: int, i: int) -> bool:
    mask = 1 << (i & 31)
    return (n & mask) != 0
