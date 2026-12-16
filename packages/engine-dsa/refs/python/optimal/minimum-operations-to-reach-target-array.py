from typing import List


def solve(nums: List[int], target: List[int]) -> int:
    return len({x for x, t in zip(nums, target) if x != t})
