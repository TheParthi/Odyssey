from typing import List


def solve(nums: List[int], goodNumbers: List[int]) -> int:
    good = set(goodNumbers)
    run = best = 0
    for x in nums:
        if x in good:
            run += 1
            best = max(best, run)
        else:
            run = 0
    return best
