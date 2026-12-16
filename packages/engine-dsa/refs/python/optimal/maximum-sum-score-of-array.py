from typing import List


def solve(nums: List[int]) -> int:
    total = sum(nums)
    prefix = 0
    best = float('-inf')
    for x in nums:
        prefix += x
        suffix = total - prefix + x
        best = max(best, prefix, suffix)
    return best
