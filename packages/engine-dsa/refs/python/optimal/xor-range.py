from typing import Any, List, Optional


def up_to(n):
    m = n % 4
    if m == 0:
        return n
    if m == 1:
        return 1
    if m == 2:
        return n + 1
    return 0


def solve(l: int, r: int) -> int:
    return up_to(l - 1) ^ up_to(r)
