from typing import Any, List, Optional


def solve(s: str) -> int:
    best = 0
    n = len(s)
    for i in range(n):
        seen = set()
        for j in range(i, n):
            seen.add(s[j])
            if len(seen) > 2:
                break
            best = max(best, j - i + 1)
    return best
