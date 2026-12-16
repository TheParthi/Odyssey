from typing import List


def solve(nums: List[int], x: int) -> List[int]:
    floor = ceil = -1
    for v in nums:
        if v <= x:
            floor = v
        if v >= x and ceil == -1:
            ceil = v
    return [floor, ceil]
