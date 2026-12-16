from typing import List


def solve(pages: List[int], m: int) -> int:
    if m > len(pages):
        return -1
    lo, hi = max(pages), sum(pages)
    while lo < hi:
        cap = (lo + hi) // 2
        students = 1
        load = 0
        for p in pages:
            if load + p > cap:
                students += 1
                load = 0
            load += p
        if students <= m:
            hi = cap
        else:
            lo = cap + 1
    return lo
