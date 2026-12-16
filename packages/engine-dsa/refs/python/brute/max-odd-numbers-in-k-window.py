from typing import List


def solve(nums: List[int], k: int) -> int:
    best = 0
    s = 0
    while s + k <= len(nums):
        odd = sum(1 for i in range(s, s + k) if nums[i] % 2 != 0)
        best = max(best, odd)
        s += 1
    return best
