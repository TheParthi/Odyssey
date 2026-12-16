from typing import List


def solve(nums: List[int]) -> int:
    MOD = 1000000007
    total = 0
    n = len(nums)
    for i in range(n):
        s = nums[i]
        total = (total + s) % MOD
        step = 0
        for j in range(i + 1, n):
            if step == 0:
                step = nums[j] - nums[j - 1]
            if nums[j] - nums[j - 1] != step or (step != 1 and step != -1):
                break
            s += nums[j]
            total = (total + s) % MOD
    return total
