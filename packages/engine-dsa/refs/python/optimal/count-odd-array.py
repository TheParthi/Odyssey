from typing import List


def solve(nums: List[int]) -> int:
    count = 0
    for x in nums:
        # Same rule as the JS/Java remainder: a negative odd number has remainder -1, not 1.
        if x > 0 and x % 2 == 1:
            count += 1
    return count
