from typing import Any, List, Optional

def solve(points: List[List[int]], k: int) -> int:
    x0 = min(p[0] for p in points)
    x1 = max(p[0] for p in points)
    y0 = min(p[1] for p in points)
    y1 = max(p[1] for p in points)
    lo, hi = 0, x1 - x0 + y1 - y0
    while lo < hi:
        mid = (lo + hi) // 2
        ok = False
        for x in range(x0, x1 + 1):
            for y in range(y0, y1 + 1):
                c = 0
                for px, py in points:
                    if abs(px - x) + abs(py - y) <= mid:
                        c += 1
                if c >= k:
                    ok = True
                    break
            if ok:
                break
        if ok:
            hi = mid
        else:
            lo = mid + 1
    return lo
