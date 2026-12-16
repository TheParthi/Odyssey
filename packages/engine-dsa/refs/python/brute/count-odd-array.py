from typing import List


def solve(nums: List[int]) -> int:
    # A negative odd number has remainder -1 in JS/Java, so it is not counted.
    odds = [x for x in nums if x > 0 and x % 2 == 1]
    return len(odds)
