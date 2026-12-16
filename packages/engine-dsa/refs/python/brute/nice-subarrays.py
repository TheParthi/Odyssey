import math
from typing import List


def solve(nums: List[int], k: int) -> int:
    total = 0
    for i in range(len(nums)):
        odd = 0
        for j in range(i, len(nums)):
            odd += int(math.fmod(nums[j], 2))
            if odd == k:
                total += 1
    return total
