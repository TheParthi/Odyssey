from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    jumps = [float("inf")] * n
    jumps[0] = 0
    for i in range(n):
        for j in range(i + 1, min(i + nums[i], n - 1) + 1):
            jumps[j] = min(jumps[j], jumps[i] + 1)
    return jumps[n - 1]
