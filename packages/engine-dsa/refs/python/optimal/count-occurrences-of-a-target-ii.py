from typing import List


def solve(nums: List[int], target: int) -> int:
    def count(i: int, found: int) -> int:
        if i == len(nums):
            return found
        if nums[i] == target:
            return count(i + 1, found + 1)
        return count(i + 1, found)

    return count(0, 0)
