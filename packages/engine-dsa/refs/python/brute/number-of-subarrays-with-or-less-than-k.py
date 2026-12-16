from typing import List


def solve(nums: List[int], k: int) -> int:
    total = 0
    n = len(nums)
    for i in range(n):
        cur = 0
        for j in range(i, n):
            cur |= nums[j]
            if cur > k:
                break
            total += 1
    return total
