from typing import Any, List, Optional


def solve(s: str) -> int:
    first = [0, -1]
    p = 0
    best = 0
    for r in range(len(s)):
        p ^= int(s[r])
        if first[p] == -1:
            first[p] = r + 1
        if first[1 - p] != -1:
            best = max(best, r + 1 - first[1 - p])
    return best
