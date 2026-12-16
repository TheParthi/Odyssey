from typing import List


def solve(nums: List[int], k: int) -> int:
    best = 0
    for i in range(k + 1):
        for j in range(k, len(nums)):
            low = nums[i]
            for t in range(i + 1, j + 1):
                if nums[t] < low:
                    low = nums[t]
            best = max(best, low * (j - i + 1))
    return best
