from typing import List


def solve(nums: List[int], k: int) -> int:
    odd = sum(1 for i in range(k) if nums[i] % 2 != 0)
    best = odd
    for i in range(k, len(nums)):
        if nums[i] % 2 != 0:
            odd += 1
        if nums[i - k] % 2 != 0:
            odd -= 1
        best = max(best, odd)
    return best
