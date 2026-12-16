from typing import List


def solve(nums: List[int]) -> int:
    first = second = -1
    for x in nums:
        if x > first:
            second, first = first, x
        elif second < x < first:
            second = x
    return second
