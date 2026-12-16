from typing import List


def solve(nums: List[int], target: int) -> int:
    count = 0
    for x in nums:
        if x == target:
            count += 1
    return count
