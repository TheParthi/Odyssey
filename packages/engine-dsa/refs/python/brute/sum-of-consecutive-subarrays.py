from typing import List


def solve(nums: List[int]) -> int:
    MOD = 1000000007
    total = 0
    n = len(nums)
    for i in range(n):
        for j in range(i, n):
            step = nums[i + 1] - nums[i] if j > i else 1
            ok = step == 1 or step == -1
            s = nums[i]
            for k in range(i + 1, j + 1):
                if nums[k] - nums[k - 1] != step:
                    ok = False
                s += nums[k]
            if ok:
                total = (total + s) % MOD
    return total
