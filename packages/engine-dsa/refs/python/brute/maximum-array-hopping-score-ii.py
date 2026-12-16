from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    best = [0] * n
    for j in range(1, n):
        for i in range(j):
            cand = best[i] + (j - i) * nums[j]
            if cand > best[j]:
                best[j] = cand
    return best[n - 1]
