from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    def best(i):
        if i < 0:
            return 0
        if i == 0:
            return nums[0]
        return max(nums[i] + best(i - 2), best(i - 1))

    return best(len(nums) - 1)
