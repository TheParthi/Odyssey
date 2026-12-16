from typing import List


def solve(nums: List[int]) -> List[int]:
    largest = smallest = nums[0]
    for x in nums[1:]:
        if x > largest:
            largest = x
        if x < smallest:
            smallest = x
    return [largest, smallest]
