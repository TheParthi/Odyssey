from typing import Any, List, Optional

def solve(nums: List[int], low: int, high: int) -> int:
    count = 0
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            x = nums[i] ^ nums[j]
            if low <= x <= high:
                count += 1
    return count
