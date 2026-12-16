from typing import Any, List, Optional

def solve(s: str) -> int:
    best = len(s)
    for k in range(len(s) + 1):
        cost = 0
        for i in range(len(s)):
            small = s[i] >= 'a'
            if i < k and small:
                cost += 1
            elif i >= k and not small:
                cost += 1
        best = min(best, cost)
    return best
