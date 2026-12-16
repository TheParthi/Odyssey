from typing import List


def solve(nums: List[int], k: int) -> int:
    count = 0
    n = len(nums)
    for i in range(n):
        xr = 0
        for j in range(i, n):
            xr ^= nums[j]
            if xr == k:
                count += 1
    return count
