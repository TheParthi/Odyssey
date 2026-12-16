from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    n = len(nums)
    best = nums[0]
    cur = 0
    for x in nums:
        cur = max(cur + x, x)
        best = max(best, cur)
    right_best = [0] * n
    suffix = 0
    for i in range(n - 1, -1, -1):
        suffix += nums[i]
        right_best[i] = suffix if i == n - 1 else max(right_best[i + 1], suffix)
    prefix = 0
    for i in range(n - 1):
        prefix += nums[i]
        best = max(best, prefix + right_best[i + 1])
    return best
