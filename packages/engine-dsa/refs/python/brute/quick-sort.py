from typing import List


def solve(nums: List[int]) -> List[int]:
    if len(nums) <= 1:
        return list(nums)
    pivot = nums[-1]
    less = [x for x in nums if x < pivot]
    same = [x for x in nums if x == pivot]
    more = [x for x in nums if x > pivot]
    return solve(less) + same + solve(more)
