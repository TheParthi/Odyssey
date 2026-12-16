from typing import List


def solve(nums: List[int], target: int) -> List[int]:
    first = last = -1
    for i, x in enumerate(nums):
        if x == target:
            if first == -1:
                first = i
            last = i
    return [first, last]
