import sys
from typing import List


def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(10000)

    def gcd(a, b):
        while b:
            a, b = b, a % b
        return a

    INF = len(nums) + 1
    memo = [-1] * len(nums)

    def best(start: int) -> int:
        if start == len(nums):
            return 0
        if memo[start] != -1:
            return memo[start]
        fewest = INF
        for end in range(start, len(nums)):
            if gcd(nums[start], nums[end]) > 1:
                fewest = min(fewest, 1 + best(end + 1))
        memo[start] = fewest
        return fewest

    answer = best(0)
    return -1 if answer >= INF else answer
