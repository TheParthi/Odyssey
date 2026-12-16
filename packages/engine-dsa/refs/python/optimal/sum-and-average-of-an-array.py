from typing import List


def solve(nums: List[int]) -> Result:
    s = 0
    for x in nums:
        s += x
    return Result(s, s / len(nums))
