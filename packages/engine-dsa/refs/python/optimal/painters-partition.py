from typing import Any, List, Optional

def solve(boards: List[int], painters: int, time: int) -> int:
    lo, hi = max(boards), sum(boards)
    while lo < hi:
        mid = lo + (hi - lo) // 2
        used, load = 1, 0
        for b in boards:
            if load + b > mid:
                used += 1
                load = b
            else:
                load += b
        if used <= painters:
            hi = mid
        else:
            lo = mid + 1
    return (lo * time) % 10000003
