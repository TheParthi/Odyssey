from typing import Any, List, Optional


def solve(start: int, goal: int) -> int:
    diff = (start ^ goal) & 0xFFFFFFFF
    flips = 0
    while diff:
        diff &= diff - 1
        flips += 1
    return flips
