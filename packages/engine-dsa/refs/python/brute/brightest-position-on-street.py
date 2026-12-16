from typing import List


def solve(lights: List[List[int]]) -> int:
    lo = min(p - r for p, r in lights)
    hi = max(p + r for p, r in lights)
    best = -1
    answer = lo
    for x in range(lo, hi + 1):
        bright = sum(1 for p, r in lights if abs(x - p) <= r)
        if bright > best:
            best = bright
            answer = x
    return answer
