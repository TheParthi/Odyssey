from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    most = 1
    for mask in range(1 << (n - 1)):
        blocks: List[int] = []
        s = nums[0]
        for g in range(1, n):
            if (mask >> (g - 1)) & 1:
                blocks.append(s)
                s = nums[g]
            else:
                s += nums[g]
        blocks.append(s)
        if blocks == blocks[::-1] and len(blocks) > most:
            most = len(blocks)
    return n - most
