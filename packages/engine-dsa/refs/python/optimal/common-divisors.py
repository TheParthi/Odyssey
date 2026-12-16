from typing import List


def solve(nums: List[int]) -> int:
    top = max(nums)
    cnt = [0] * (top + 1)
    for x in nums:
        cnt[x] += 1
    g = top + 1
    hits = 0
    while hits < 2:
        g -= 1
        hits = sum(cnt[g::g])
    return g
