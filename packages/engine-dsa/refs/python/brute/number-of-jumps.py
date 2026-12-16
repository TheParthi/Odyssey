from typing import Any, List, Optional


def solve(nums: List[int], k: int) -> int:
    n = len(nums)
    count = 0
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] + k < nums[j]:
                count += 1
    return count
