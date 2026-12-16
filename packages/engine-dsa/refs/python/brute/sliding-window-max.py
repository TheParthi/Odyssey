from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> List[int]:
    out = []
    i = 0
    while i + k <= len(nums):
        best = nums[i]
        for j in range(i + 1, i + k):
            if nums[j] > best:
                best = nums[j]
        out.append(best)
        i += 1
    return out
