from typing import Any, List, Optional

def solve(nums: List[int], locked: List[int]) -> int:
    n = len(nums)
    for a in range(n):
        for b in range(a + 1, n):
            if nums[a] == 3 and nums[b] == 1:
                return -1
    unlocks = 0
    for i in range(n - 1):
        left_max = max(nums[:i + 1])
        right_min = min(nums[i + 1:])
        if left_max > right_min and locked[i] == 1:
            unlocks += 1
    return unlocks
