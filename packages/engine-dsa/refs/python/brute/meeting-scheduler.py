from typing import List


def solve(slots1: List[List[int]], slots2: List[List[int]], duration: int) -> List[int]:
    best = -1
    for a in slots1:
        for b in slots2:
            lo = max(a[0], b[0])
            hi = min(a[1], b[1])
            if hi - lo >= duration and (best == -1 or lo < best):
                best = lo
    if best == -1:
        return []
    return [best, best + duration]
