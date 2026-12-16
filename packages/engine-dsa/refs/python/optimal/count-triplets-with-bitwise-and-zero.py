from typing import List


def solve(nums: List[int]) -> int:
    full = 1
    mx = max(nums)
    while full < mx:
        full = full * 2 + 1
    pairs = {}
    for x in nums:
        for y in nums:
            b = x & y
            pairs[b] = pairs.get(b, 0) + 1
    count = 0
    for z in nums:
        free = full & ~z
        sub = free
        while True:
            count += pairs.get(sub, 0)
            if sub == 0:
                break
            sub = (sub - 1) & free
    return count
