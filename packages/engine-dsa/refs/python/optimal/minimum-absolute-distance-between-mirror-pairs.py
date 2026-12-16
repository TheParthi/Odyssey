from typing import List


def rev(x: int) -> int:
    r = 0
    while x > 0:
        r = r * 10 + x % 10
        x //= 10
    return r


def solve(nums: List[int]) -> int:
    want = {}
    best = -1
    for j, v in enumerate(nums):
        if v in want:
            d = j - want[v]
            if best == -1 or d < best:
                best = d
        want[rev(v)] = j
    return best
