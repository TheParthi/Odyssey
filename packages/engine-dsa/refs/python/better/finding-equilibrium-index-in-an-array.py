from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    n = len(nums)
    pre = [0] * (n + 1)
    for i in range(n):
        pre[i + 1] = pre[i] + nums[i]
    for i in range(n):
        if pre[i] == pre[n] - pre[i + 1]:
            return i
    return -1
