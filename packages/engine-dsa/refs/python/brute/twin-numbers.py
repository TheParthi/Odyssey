from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    i = -1
    count = 0
    while count != 2:
        i += 1
        count = sum(1 for x in nums if x == nums[i])
    return nums[i]
