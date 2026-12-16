from typing import List


def solve(boxes: List[List[int]]) -> int:
    srt = sorted(boxes, key=lambda b: (b[0], -b[1]))
    tails = []
    for _, h in srt:
        lo, hi = 0, len(tails)
        while lo < hi:
            mid = (lo + hi) >> 1
            if tails[mid] < h:
                lo = mid + 1
            else:
                hi = mid
        if lo == len(tails):
            tails.append(h)
        else:
            tails[lo] = h
    return len(tails)
