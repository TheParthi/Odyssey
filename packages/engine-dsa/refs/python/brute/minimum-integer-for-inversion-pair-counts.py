from typing import Any, List, Optional


def solve(nums: List[int], k: int) -> int:
    n = len(nums)
    diffs = []
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] > nums[j]:
                diffs.append(nums[i] - nums[j])
    if len(diffs) < k:
        return -1
    diffs.sort()
    return diffs[k - 1]
