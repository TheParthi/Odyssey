from typing import Any, List, Optional


def solve(nums: List[int], d: int) -> int:
    n = len(nums)
    count = 0
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                if (nums[i] + nums[j] + nums[k]) % d == 0:
                    count += 1
    return count
