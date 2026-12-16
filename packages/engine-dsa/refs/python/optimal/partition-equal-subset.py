from typing import List


def solve(nums: List[int]) -> bool:
    total = sum(nums)
    if total % 2 == 1:
        return False
    half = total // 2
    can = [False] * (half + 1)
    can[0] = True
    for x in nums:
        for t in range(half, x - 1, -1):
            if can[t - x]:
                can[t] = True
    return can[half]
