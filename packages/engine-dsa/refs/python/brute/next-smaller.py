from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    ans = []
    for i in range(len(nums)):
        found = -1
        for j in range(i + 1, len(nums)):
            if nums[j] < nums[i]:
                found = nums[j]
                break
        ans.append(found)
    return ans
