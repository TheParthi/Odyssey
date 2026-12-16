from typing import List


def solve(nums: List[int], k: int) -> bool:
    n = len(nums)
    for mask in range(1, 1 << n):
        total = 0
        for i in range(n):
            if mask & (1 << i):
                total += nums[i]
        if total == k:
            return True
    return False
