from typing import Any, List, Optional

def solve(s: str) -> str:
    best = s
    n = len(s)
    for k in range(1, n + 1):
        front = s[:k][::-1] + s[k:]
        back = s[:n - k] + s[n - k:][::-1]
        if front < best:
            best = front
        if back < best:
            best = back
    return best
