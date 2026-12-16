from typing import List


def solve(nums: List[int], k: int) -> int:
    sums: List[int] = []
    n = len(nums)
    for i in range(n):
        run = 0
        for j in range(i, n):
            run += nums[j]
            sums.append(run)
    sums.sort()
    return sums[k - 1]
