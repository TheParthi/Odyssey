from typing import List


def solve(nums: List[int], k: int) -> int:
    n = len(nums)
    best = -1
    for mask in range(1 << n):
        count = 0
        s = 0
        for j in range(n):
            if (mask >> j) & 1:
                count += 1
                s += nums[j]
        if count == k and s % 2 == 0 and s > best:
            best = s
    return best
