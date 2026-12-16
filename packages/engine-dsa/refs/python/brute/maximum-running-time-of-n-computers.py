from typing import Any, List, Optional

def solve(n: int, batteries: List[int]) -> int:
    total = 0
    for b in batteries:
        total += b
    best = 0
    for t in range(1, total // n + 1):
        power = 0
        for b in batteries:
            power += min(b, t)
        if power >= n * t:
            best = t
    return best
