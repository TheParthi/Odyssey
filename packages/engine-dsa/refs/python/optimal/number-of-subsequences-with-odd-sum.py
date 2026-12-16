from typing import List


def solve(nums: List[int]) -> int:
    MOD = 1000000007
    even = odd = 0
    for x in nums:
        if x % 2 == 0:
            even, odd = (2 * even + 1) % MOD, (2 * odd) % MOD
        else:
            even, odd = (even + odd) % MOD, (odd + even + 1) % MOD
    return odd
