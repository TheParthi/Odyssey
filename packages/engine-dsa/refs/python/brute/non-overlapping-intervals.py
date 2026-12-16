from typing import List


def solve(intervals: List[List[int]]) -> int:
    n = len(intervals)
    best_keep = 0
    for mask in range(1, 1 << n):
        kept = sorted((intervals[i] for i in range(n) if (mask >> i) & 1), key=lambda iv: iv[0])
        if all(kept[k][0] >= kept[k - 1][1] for k in range(1, len(kept))):
            best_keep = max(best_keep, len(kept))
    return n - best_keep
