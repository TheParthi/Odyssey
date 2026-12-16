from typing import List


def solve(nums: List[int], target: int) -> int:
    def back(i: int) -> int:
        if i < 0:
            return -1
        if nums[i] == target:
            return i
        return back(i - 1)

    return back(len(nums) - 1)
