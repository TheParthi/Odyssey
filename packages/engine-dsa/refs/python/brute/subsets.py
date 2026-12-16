from typing import List


def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    out = []
    for mask in range(1 << n):
        s = 0
        for k in range(n):
            if mask & (1 << k):
                s += nums[k]
        out.append(s)
    out.sort()
    return out
