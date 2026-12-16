from typing import List


def solve(nums: List[int]) -> int:
    best = 0
    for x in nums:
        length = 1
        while x + 1 in nums:
            x += 1
            length += 1
        best = max(best, length)
    return best
