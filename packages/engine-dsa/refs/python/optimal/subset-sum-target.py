from typing import List


def solve(nums: List[int], target: int) -> bool:
    can = [False] * (target + 1)
    can[0] = True
    for x in nums:
        for t in range(target, x - 1, -1):
            if can[t - x]:
                can[t] = True
    return can[target]
