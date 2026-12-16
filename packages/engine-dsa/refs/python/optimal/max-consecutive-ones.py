from typing import List


def solve(nums: List[int]) -> int:
    best = run = 0
    for x in nums:
        if x == 1:
            run += 1
            best = max(best, run)
        else:
            run = 0
    return best
