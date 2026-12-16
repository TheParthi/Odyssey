from typing import List


def solve(nums: List[int], k: int) -> int:
    best = 0
    left_min = nums[k]
    for i in range(k, -1, -1):
        left_min = min(left_min, nums[i])
        low = left_min
        for j in range(k, len(nums)):
            low = min(low, nums[j])
            best = max(best, low * (j - i + 1))
    return best
