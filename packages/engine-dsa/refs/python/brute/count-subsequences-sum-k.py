from typing import List


def solve(nums: List[int], k: int) -> int:
    n = len(nums)
    count = 0
    for mask in range(1, 1 << n):
        total = 0
        for i in range(n):
            if mask & (1 << i):
                total += nums[i]
        if total == k:
            count += 1
    return count
