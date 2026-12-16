from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> bool:
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            total = 0
            for t in range(i, j + 1):
                total += nums[t]
            if total % k == 0:
                return True
    return False
