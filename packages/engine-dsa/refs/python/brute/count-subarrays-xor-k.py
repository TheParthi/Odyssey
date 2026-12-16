from typing import List


def solve(nums: List[int], k: int) -> int:
    count = 0
    n = len(nums)
    for i in range(n):
        for j in range(i, n):
            xr = 0
            for x in range(i, j + 1):
                xr ^= nums[x]
            if xr == k:
                count += 1
    return count
