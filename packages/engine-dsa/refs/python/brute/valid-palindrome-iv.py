from typing import Any, List, Optional


def solve(s: str) -> bool:
    rev = s[::-1]
    diff = 0
    for i in range(len(s)):
        if s[i] != rev[i]:
            diff += 1
    return diff <= 4
