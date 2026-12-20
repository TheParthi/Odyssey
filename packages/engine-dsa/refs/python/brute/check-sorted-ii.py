from typing import List


def solve(nums: List[int]) -> bool:
    def go(i: int) -> bool:
        if i >= len(nums) - 1:
            return True
        if nums[i] > nums[i + 1]:
            return False
        return go(i + 1)

    return go(0)
