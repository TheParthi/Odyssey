from typing import List


def solve(nums: List[int], k: int) -> int:
    def count(i: int, total: int) -> int:
        if total > k:
            return 0
        if i == len(nums):
            return 1 if total == k else 0
        return count(i + 1, total + nums[i]) + count(i + 1, total)

    return count(0, 0)
