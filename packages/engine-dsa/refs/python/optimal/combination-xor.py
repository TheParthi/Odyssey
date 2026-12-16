from typing import List


def solve(nums: List[int], k: int) -> List[List[int]]:
    n = len(nums)
    xr = [0] * (1 << n)
    result = []
    for mask in range(1, 1 << n):
        low = mask & -mask
        xr[mask] = xr[mask ^ low] ^ nums[low.bit_length() - 1]
        if xr[mask] == k:
            result.append([v for j, v in enumerate(nums) if (mask >> j) & 1])
    return result
