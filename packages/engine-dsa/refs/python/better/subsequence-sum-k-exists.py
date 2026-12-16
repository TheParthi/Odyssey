from typing import List


def solve(nums: List[int], k: int) -> bool:
    def go(i: int, total: int) -> bool:
        if total == k:
            return True
        if i == len(nums) or total > k:
            return False
        return go(i + 1, total + nums[i]) or go(i + 1, total)

    return go(0, 0)
