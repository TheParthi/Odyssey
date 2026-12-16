import sys
from typing import List


def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(10000)

    def gcd(a, b):
        while b:
            a, b = b, a % b
        return a

    memo = [-1] * len(nums)

    def best(start: int) -> int:
        if start == len(nums):
            return 0
        if memo[start] != -1:
            return memo[start]
        fewest = len(nums) + 1
        g = 0
        for end in range(start, len(nums)):
            g = gcd(g, nums[end])
            if g > 1:
                fewest = min(fewest, 1 + best(end + 1))
        memo[start] = fewest
        return fewest

    return best(0)
