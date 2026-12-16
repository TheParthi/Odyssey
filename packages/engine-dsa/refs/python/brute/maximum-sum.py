from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    best = None
    for i in range(n + 1):
        for j in range(i, n + 1):
            s = 0
            for k in range(n):
                if k < i or k >= j:
                    s -= nums[k]
                else:
                    s += nums[k]
            best = s if best is None else max(best, s)
    return best
