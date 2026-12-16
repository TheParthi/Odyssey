from typing import List


def solve(nums: List[int], target: int) -> bool:
    count = 0
    for v in nums:
        if v == target:
            count += 1
    return count * 2 > len(nums)
