from typing import List


def solve(nums: List[int]) -> int:
    hi = [1, None, None, None, None, None]
    lo = [1, None, None, None, None, None]
    for x in nums:
        for c in range(5, 0, -1):
            if hi[c - 1] is None:
                continue
            a = hi[c - 1] * x
            b = lo[c - 1] * x
            hi[c] = max(a, b) if hi[c] is None else max(hi[c], a, b)
            lo[c] = min(a, b) if lo[c] is None else min(lo[c], a, b)
    return hi[5]
