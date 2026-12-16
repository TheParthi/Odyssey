from typing import List


def solve(nums: List[int]) -> int:
    MOD = 1000000007
    n = len(nums)
    up_count = [0] * n
    up_sum = [0] * n
    down_count = [0] * n
    down_sum = [0] * n
    total = 0
    for i in range(n):
        up_count[i] = 1
        down_count[i] = 1
        for j in range(i):
            if nums[j] == nums[i] - 1:
                up_count[i] = (up_count[i] + up_count[j]) % MOD
                up_sum[i] = (up_sum[i] + up_sum[j]) % MOD
            if nums[j] == nums[i] + 1:
                down_count[i] = (down_count[i] + down_count[j]) % MOD
                down_sum[i] = (down_sum[i] + down_sum[j]) % MOD
        up_sum[i] = (up_sum[i] + nums[i] * up_count[i]) % MOD
        down_sum[i] = (down_sum[i] + nums[i] * down_count[i]) % MOD
        total = (total + up_sum[i] + down_sum[i] - nums[i]) % MOD
    return total
