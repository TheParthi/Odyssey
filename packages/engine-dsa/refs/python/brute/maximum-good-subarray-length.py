from typing import List


def solve(nums: List[int], badNumbers: List[int]) -> int:
    best = 0
    n = len(nums)
    for i in range(n):
        seen = set()
        for j in range(i, n):
            if nums[j] in badNumbers:
                seen.add(nums[j])
            if len(seen) == len(badNumbers):
                break
            best = max(best, j - i + 1)
    return best
