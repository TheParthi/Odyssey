from typing import List


def solve(nums: List[int], target: int) -> int:
    hits = [i for i, x in enumerate(nums) if x == target]
    return hits[0] if hits else -1
