from typing import Any, List, Optional

def solve(y: List[int]) -> int:
    best = 0
    for v in y:
        for h in (2 * v, 2 * v + 1):
            hits = 0
            for i in range(len(y)):
                if 2 * y[i] == h:
                    hits += 1
            for i in range(len(y) - 1):
                lo = 2 * min(y[i], y[i + 1])
                hi = 2 * max(y[i], y[i + 1])
                if lo < h < hi:
                    hits += 1
            if hits > best:
                best = hits
    return best
