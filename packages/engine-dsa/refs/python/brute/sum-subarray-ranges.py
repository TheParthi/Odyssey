from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    total = 0
    for i in range(len(nums)):
        low = high = nums[i]
        for j in range(i, len(nums)):
            low = min(low, nums[j])
            high = max(high, nums[j])
            total += high - low
    return total
