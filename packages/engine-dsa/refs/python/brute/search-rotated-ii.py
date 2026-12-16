from typing import List


def solve(nums: List[int], target: int) -> bool:
    for x in nums:
        if x == target:
            return True
    return False
