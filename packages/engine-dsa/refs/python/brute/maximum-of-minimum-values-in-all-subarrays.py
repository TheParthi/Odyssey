from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    ans = [-1] * n
    for s in range(n):
        low = nums[s]
        for e in range(s, n):
            if nums[e] < low:
                low = nums[e]
            if low > ans[e - s]:
                ans[e - s] = low
    return ans
