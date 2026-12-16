from typing import List


def solve(nums: List[int]) -> int:
    smallest = nums[0]
    for x in nums[1:]:
        if x < smallest:
            smallest = x
    total = 0
    m = smallest
    while m > 0:
        total += m % 10
        m //= 10
    return 1 if total % 2 == 0 else 0
