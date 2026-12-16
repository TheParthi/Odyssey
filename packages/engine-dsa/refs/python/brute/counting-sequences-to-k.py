from typing import List


def solve(nums: List[int], k: int) -> int:
    def count(i, top, bottom):
        if i == len(nums):
            return 1 if top == k * bottom else 0
        x = nums[i]
        return count(i + 1, top * x, bottom) + count(i + 1, top, bottom * x) + count(i + 1, top, bottom)

    return count(0, 1, 1)
