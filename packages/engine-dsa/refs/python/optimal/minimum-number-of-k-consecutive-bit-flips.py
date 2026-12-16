from typing import List


def solve(nums: List[int], k: int) -> int:
    n = len(nums)
    ends = [0] * (n + 1)
    active = flips = 0
    for i in range(n):
        active -= ends[i]
        if (nums[i] + active) % 2 == 0:
            if i + k > n:
                return -1
            active += 1
            ends[i + k] += 1
            flips += 1
    return flips
