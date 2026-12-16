from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> List[int]:
    for _ in range(k):
        if nums:
            nums.pop()
    return nums
