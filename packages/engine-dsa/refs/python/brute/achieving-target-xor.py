from typing import List


def solve(nums: List[int], target: int) -> int:
    n = len(nums)
    best = -1
    for mask in range(1 << n):
        xor = 0
        kept = 0
        for i in range(n):
            if (mask >> i) & 1:
                xor ^= nums[i]
                kept += 1
        if xor == target and kept > best:
            best = kept
    return -1 if best == -1 else n - best
