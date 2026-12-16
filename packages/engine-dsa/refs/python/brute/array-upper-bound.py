from typing import List


def solve(nums: List[int], target: int) -> int:
    last = -1
    for i, v in enumerate(nums):
        if v == target:
            last = i
    return last
