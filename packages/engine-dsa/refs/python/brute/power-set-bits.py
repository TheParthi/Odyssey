from typing import List


def solve(nums: List[int]) -> List[List[int]]:
    out = [[]]
    for v in nums:
        grown = [s + [v] for s in out]
        out = out + grown
    return out
