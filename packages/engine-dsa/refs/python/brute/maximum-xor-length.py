from typing import Any, List, Optional


def solve(s: str) -> int:
    best = 0
    for l in range(len(s)):
        x = 0
        for r in range(l, len(s)):
            x ^= int(s[r])
            if x == 1 and r - l + 1 > best:
                best = r - l + 1
    return best
