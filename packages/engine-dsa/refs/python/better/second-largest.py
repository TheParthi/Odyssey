from typing import List


def solve(nums: List[int]) -> int:
    largest = -1
    for x in nums:
        if x > largest:
            largest = x
    second = -1
    for x in nums:
        if x != largest and x > second:
            second = x
    return second
