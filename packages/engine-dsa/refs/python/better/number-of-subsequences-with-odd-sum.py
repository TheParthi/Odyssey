import sys
from typing import List


def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(10000)
    MOD = 1000000007
    memo = [-1] * (2 * (len(nums) + 1))

    def ways(i: int, parity: int) -> int:
        if i == len(nums):
            return parity
        key = 2 * i + parity
        if memo[key] != -1:
            return memo[key]
        skip = ways(i + 1, parity)
        take = ways(i + 1, (parity + nums[i]) % 2)
        memo[key] = (skip + take) % MOD
        return memo[key]

    return ways(0, 0)
