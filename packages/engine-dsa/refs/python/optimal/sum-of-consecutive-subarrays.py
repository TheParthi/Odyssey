from typing import List


def solve(nums: List[int]) -> int:
    MOD = 1000000007
    uc, us, dc, ds = 1, nums[0], 1, nums[0]
    total = nums[0] % MOD
    for i in range(1, len(nums)):
        if nums[i] - nums[i - 1] == 1:
            uc += 1
            us = (us + uc * nums[i]) % MOD
        else:
            uc, us = 1, nums[i]
        if nums[i] - nums[i - 1] == -1:
            dc += 1
            ds = (ds + dc * nums[i]) % MOD
        else:
            dc, ds = 1, nums[i]
        total = (total + us + ds - nums[i] + MOD) % MOD
    return total
