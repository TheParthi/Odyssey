from typing import List


def solve(nums: List[int]) -> int:
    MOD = 1000000007
    uc, us, dc, ds = {}, {}, {}, {}
    total = 0
    for x in nums:
        c = (uc.get(x - 1, 0) + 1) % MOD
        s = (us.get(x - 1, 0) + x * c) % MOD
        uc[x] = (uc.get(x, 0) + c) % MOD
        us[x] = (us.get(x, 0) + s) % MOD
        total = (total + s) % MOD
        c = (dc.get(x + 1, 0) + 1) % MOD
        s = (ds.get(x + 1, 0) + x * c) % MOD
        dc[x] = (dc.get(x, 0) + c) % MOD
        ds[x] = (ds.get(x, 0) + s) % MOD
        total = (total + s - x + MOD) % MOD
    return total
