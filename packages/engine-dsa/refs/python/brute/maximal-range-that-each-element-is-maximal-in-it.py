from typing import Any, List, Optional


def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    ans = []
    for i in range(n):
        l = i
        while l > 0 and nums[l - 1] < nums[i]:
            l -= 1
        r = i
        while r < n - 1 and nums[r + 1] < nums[i]:
            r += 1
        ans.append(r - l + 1)
    return ans
