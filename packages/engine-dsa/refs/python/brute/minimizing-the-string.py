from typing import Any, List, Optional

def solve(s: str) -> str:
    best = s
    for i in range(len(s)):
        cand = s[:i] + s[i + 1:]
        if cand < best:
            best = cand
    return best
