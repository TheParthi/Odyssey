from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    best = float('-inf')
    for sq in range(n):
        for i in range(sq + 1):
            s = 0
            for j in range(i, n):
                s += nums[j] * nums[j] if j == sq else nums[j]
                if j >= sq and s > best:
                    best = s
    return best
