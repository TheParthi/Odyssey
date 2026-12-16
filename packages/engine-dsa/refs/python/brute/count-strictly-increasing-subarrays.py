from typing import List


def solve(nums: List[int]) -> int:
    count = 0
    n = len(nums)
    for i in range(n):
        count += 1
        for j in range(i + 1, n):
            if nums[j] <= nums[j - 1]:
                break
            count += 1
    return count
