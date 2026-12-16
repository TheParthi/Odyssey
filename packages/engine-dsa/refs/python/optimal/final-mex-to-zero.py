from typing import List


def solve(nums: List[int]) -> List[List[int]]:
    n = len(nums)
    if 0 not in nums:
        return [[1, n]]
    first = nums.index(0) + 1
    last = n - nums[::-1].index(0)
    if last < n:
        r = max(last, 2)
        return [[1, r], [1, n - r + 1]]
    if first > 1:
        return [[2, n], [1, 2]]
    return [[1, 2], [2, n - 1], [1, 2]]
