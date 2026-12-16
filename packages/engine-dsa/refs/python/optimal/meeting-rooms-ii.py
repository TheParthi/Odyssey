from typing import List


def solve(intervals: List[List[int]]) -> int:
    starts = sorted(m[0] for m in intervals)
    ends = sorted(m[1] for m in intervals)
    rooms = best = i = j = 0
    while i < len(starts):
        if starts[i] < ends[j]:
            rooms += 1
            best = max(best, rooms)
            i += 1
        else:
            rooms -= 1
            j += 1
    return best
