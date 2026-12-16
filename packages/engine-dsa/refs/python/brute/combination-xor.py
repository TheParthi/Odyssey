from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> List[List[int]]:
    n = len(nums)
    result = []
    for mask in range(1, 1 << n):
        x = 0
        pick = []
        for i in range(n):
            if (mask >> i) & 1:
                x ^= nums[i]
                pick.append(nums[i])
        if x == k:
            result.append(pick)
    return result
