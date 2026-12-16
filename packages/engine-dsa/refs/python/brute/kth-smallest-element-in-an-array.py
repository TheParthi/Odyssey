from typing import List


def solve(nums: List[int], k: int) -> int:
    a = sorted(nums)
    return a[k - 1]
