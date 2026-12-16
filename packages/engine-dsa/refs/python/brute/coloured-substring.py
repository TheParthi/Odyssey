from typing import Any, List, Optional

def solve(k: int, s: str) -> int:
    pattern = 'RGB'
    best = k
    for i in range(len(s) - k + 1):
        for shift in range(3):
            changes = 0
            for j in range(k):
                if s[i + j] != pattern[(shift + j) % 3]:
                    changes += 1
            best = min(best, changes)
    return best
