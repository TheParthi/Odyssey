from typing import List


def solve(nums: List[int], k: int) -> bool:
    total = sum(nums)
    if total % k != 0:
        return False
    target = total // k
    n = len(nums)
    full = (1 << n) - 1
    memo = {}

    def can(mask, fill):
        if mask == full:
            return True
        if mask in memo:
            return memo[mask]
        ok = False
        for i in range(n):
            if not mask & (1 << i) and fill + nums[i] <= target:
                ok = can(mask | (1 << i), (fill + nums[i]) % target)
                if ok:
                    break
        memo[mask] = ok
        return ok

    return can(0, 0)
