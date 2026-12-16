from typing import Any, List, Optional


def solve(nums: List[int], k: int) -> int:
    n = len(nums)
    count = 0
    for i in range(n):
        left_less = 0
        right_less = 0
        for a in range(i):
            if nums[a] < nums[i]:
                left_less += 1
        for b in range(i + 1, n):
            if nums[b] < nums[i]:
                right_less += 1
        if left_less >= k and right_less >= k:
            count += 1
    return count
