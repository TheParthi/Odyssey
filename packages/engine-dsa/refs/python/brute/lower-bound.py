from typing import List


def solve(nums: List[int], x: int) -> int:
    for i, v in enumerate(nums):
        if v >= x:
            return i
    return len(nums)
