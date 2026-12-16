from typing import List


def solve(slots1: List[List[int]], slots2: List[List[int]], duration: int) -> List[int]:
    a = sorted(slots1, key=lambda x: x[0])
    b = sorted(slots2, key=lambda x: x[0])
    i = j = 0
    while i < len(a) and j < len(b):
        lo = max(a[i][0], b[j][0])
        hi = min(a[i][1], b[j][1])
        if hi - lo >= duration:
            return [lo, lo + duration]
        if a[i][1] < b[j][1]:
            i += 1
        else:
            j += 1
    return []
