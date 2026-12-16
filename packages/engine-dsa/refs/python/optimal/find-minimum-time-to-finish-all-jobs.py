from typing import List


def solve(jobs: List[int], k: int) -> int:
    n = len(jobs)
    full = (1 << n) - 1
    total = [0] * (full + 1)
    for mask in range(1, full + 1):
        low = mask & -mask
        total[mask] = total[mask ^ low] + jobs[low.bit_length() - 1]
    prev = total[:]
    for _ in range(2, k + 1):
        cur = [0] * (full + 1)
        for mask in range(1, full + 1):
            best = prev[mask]
            sub = mask
            while sub:
                cand = max(prev[mask ^ sub], total[sub])
                if cand < best:
                    best = cand
                sub = (sub - 1) & mask
            cur[mask] = best
        prev = cur
    return prev[full]
