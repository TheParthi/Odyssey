from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    MOD = 1000000007
    n = len(nums)
    count = 0
    for i in range(n):
        balance = 0
        for j in range(i, n):
            balance += 1 if nums[j] == 1 else -1
            if balance > 0:
                count = (count + 1) % MOD
    return count
