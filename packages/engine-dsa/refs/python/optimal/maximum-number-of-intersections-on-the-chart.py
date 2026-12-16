from typing import Any, List, Optional

def solve(y: List[int]) -> int:
    diff = {}
    for i in range(len(y) - 1):
        a, b = 2 * y[i], 2 * y[i + 1]
        lo, hi = min(a, b), max(a, b)
        if i > 0 and a < b:
            lo = a + 1
        elif i > 0:
            hi = a - 1
        diff[lo] = diff.get(lo, 0) + 1
        diff[hi + 1] = diff.get(hi + 1, 0) - 1
    run = best = 0
    for h in sorted(diff):
        run += diff[h]
        if run > best:
            best = run
    return best
