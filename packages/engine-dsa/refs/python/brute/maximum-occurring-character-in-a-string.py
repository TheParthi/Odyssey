from typing import Any, List, Optional


def solve(s: str) -> str:
    best = s[0]
    best_count = 0
    for c in s:
        count = 0
        for d in s:
            if d == c:
                count += 1
        if count > best_count or (count == best_count and c < best):
            best = c
            best_count = count
    return best
