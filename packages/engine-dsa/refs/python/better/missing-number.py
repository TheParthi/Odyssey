from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    seen = [False] * (n + 1)
    for x in nums:
        seen[x] = True
    v = 0
    while v <= n and seen[v]:
        v += 1
    return v
