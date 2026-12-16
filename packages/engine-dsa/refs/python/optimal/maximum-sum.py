from typing import List


def solve(nums: List[int]) -> int:
    total = run = best_mid = 0
    for x in nums:
        total += x
        run = max(0, run + x)
        best_mid = max(best_mid, run)
    return 2 * best_mid - total
