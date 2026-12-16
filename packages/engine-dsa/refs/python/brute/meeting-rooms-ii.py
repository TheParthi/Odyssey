from typing import List


def solve(intervals: List[List[int]]) -> int:
    best = 0
    for a in intervals:
        busy = 0
        for b in intervals:
            if b[0] <= a[0] < b[1]:
                busy += 1
        best = max(best, busy)
    return best
