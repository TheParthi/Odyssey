import sys
from typing import List


def solve(nums1: List[int], nums2: List[int]) -> int:
    sys.setrecursionlimit(10000)
    MOD = 1000000007
    n = len(nums1)
    memo = {}

    def ways(i: int, diff: int) -> int:
        if i == n:
            return 0
        key = (i, diff)
        if key in memo:
            return memo[key]
        total = 0
        for d in (nums1[i], -nums2[i]):
            if diff + d == 0:
                total = (total + 1) % MOD
            total = (total + ways(i + 1, diff + d)) % MOD
        memo[key] = total
        return total

    count = 0
    for l in range(n):
        count = (count + ways(l, 0)) % MOD
    return count
