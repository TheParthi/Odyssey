from typing import Any, List, Optional

def solve(nums: List[int]) -> List[List[int]]:
    n = len(nums)
    result = []
    for mask in range(1, 1 << n):
        s = 0
        pick = []
        for i in range(n):
            if (mask >> i) & 1:
                s += nums[i]
                pick.append(nums[i])
        if s & 1:
            result.append(pick)
    return result
