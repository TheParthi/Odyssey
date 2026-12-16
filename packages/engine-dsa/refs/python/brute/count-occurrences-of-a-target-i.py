from typing import List


def solve(nums: List[int], target: int) -> int:
    rest = list(nums)
    count = 0
    while target in rest:
        rest.pop(rest.index(target))
        count += 1
    return count
