from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    ans = []
    for i in range(n):
        found = -1
        for k in range(1, n):
            j = (i + k) % n
            if nums[j] > nums[i]:
                found = nums[j]
                break
        ans.append(found)
    return ans
