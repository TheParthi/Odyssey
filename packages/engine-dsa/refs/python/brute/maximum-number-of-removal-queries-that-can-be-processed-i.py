from typing import List


def solve(nums: List[int], queries: List[int]) -> int:
    m = len(queries)

    def go(lo: int, hi: int, k: int) -> int:
        if k == m or lo > hi:
            return k
        left = go(lo + 1, hi, k + 1 if nums[lo] >= queries[k] else k)
        right = go(lo, hi - 1, k + 1 if nums[hi] >= queries[k] else k)
        return max(left, right)

    return go(0, len(nums) - 1, 0)
