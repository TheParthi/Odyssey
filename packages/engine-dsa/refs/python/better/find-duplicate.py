from typing import List


def solve(nums: List[int]) -> int:
    seen = [False] * len(nums)
    i = 0
    while not seen[nums[i]]:
        seen[nums[i]] = True
        i += 1
    return nums[i]
