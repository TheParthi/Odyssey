from typing import List


def solve(nums: List[int]) -> int:
    count = 0
    n = len(nums)
    for i in range(n):
        has_even = False
        for j in range(i, n):
            if nums[j] % 2 == 0:
                has_even = True
            if has_even:
                count += 1
    return count
