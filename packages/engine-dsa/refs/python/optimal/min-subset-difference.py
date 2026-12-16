from typing import List


def solve(nums: List[int]) -> int:
    total = sum(nums)
    half = total // 2
    can = [False] * (half + 1)
    can[0] = True
    for x in nums:
        for t in range(half, x - 1, -1):
            if can[t - x]:
                can[t] = True
    low = half
    while not can[low]:
        low -= 1
    return total - 2 * low
