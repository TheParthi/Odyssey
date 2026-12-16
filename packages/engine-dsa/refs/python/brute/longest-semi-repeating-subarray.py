from typing import List


def solve(nums: List[int], k: int) -> int:
    best = 0
    n = len(nums)
    for i in range(n):
        count = {}
        rep = 0
        for j in range(i, n):
            c = count.get(nums[j], 0) + 1
            count[nums[j]] = c
            if c == 2:
                rep += 1
            if rep > k:
                break
            best = max(best, j - i + 1)
    return best
