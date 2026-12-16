from typing import List


def solve(nums: List[int], target: int) -> List[int]:
    seen = {}
    for j, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], j]
        seen.setdefault(x, j)
    return []
