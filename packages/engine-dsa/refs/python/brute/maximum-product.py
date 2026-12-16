from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    best = None
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                for l in range(k + 1, n):
                    for t in range(l + 1, n):
                        p = nums[i] * nums[j] * nums[k] * nums[l] * nums[t]
                        if best is None or p > best:
                            best = p
    return best
