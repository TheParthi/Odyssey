from typing import List


def solve(nums: List[int]) -> List[int]:
    INF = float('inf')
    ops, rng = INF, INF
    for start in range(2):
        lo, hi, wrong = INF, -INF, 0
        for i, x in enumerate(nums):
            if abs(x) % 2 == (i + start) % 2:
                lo = min(lo, x)
                hi = max(hi, x)
            else:
                wrong += 1
        low, high, stuck = lo, hi, False
        for i, x in enumerate(nums):
            if abs(x) % 2 != (i + start) % 2:
                low = min(low, x + 1)
                high = max(high, x - 1)
                stuck = stuck or (x == lo and x == hi)
        r = 1 if stuck and high == low else high - low
        if wrong < ops:
            ops, rng = wrong, r
        elif wrong == ops:
            rng = min(rng, r)
    return [int(ops), int(rng)]
