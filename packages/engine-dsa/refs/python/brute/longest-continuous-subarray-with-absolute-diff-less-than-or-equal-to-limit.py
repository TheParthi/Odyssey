from typing import Any, List, Optional

def solve(nums: List[int], limit: int) -> int:
    best = 0
    for i in range(len(nums)):
        low = high = nums[i]
        for j in range(i, len(nums)):
            low = min(low, nums[j])
            high = max(high, nums[j])
            if high - low > limit:
                break
            best = max(best, j - i + 1)
    return best
