from typing import Any, List, Optional

def solve(pages: List[int], students: int) -> int:
    if students > len(pages):
        return -1
    lo, hi = max(pages), sum(pages)
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        count, load = 1, 0
        for p in pages:
            if load + p > mid:
                count += 1
                load = p
            else:
                load += p
        if count <= students:
            hi = mid - 1
        else:
            lo = mid + 1
    return lo
