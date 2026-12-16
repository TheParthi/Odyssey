from typing import List


def solve(nums: List[int], goodNumbers: List[int]) -> int:
    best = 0
    n = len(nums)
    for i in range(n):
        j = i
        while j < n and nums[j] in goodNumbers:
            j += 1
        best = max(best, j - i)
    return best
