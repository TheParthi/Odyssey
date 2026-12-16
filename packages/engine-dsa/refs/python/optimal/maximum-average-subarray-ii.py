from typing import List


def solve(nums: List[int], k: int) -> float:
    lo = float(min(nums))
    hi = float(max(nums))
    for _ in range(20):
        mid = (lo + hi) / 2
        cur = prev = min_prev = 0.0
        ok = False
        for i in range(k):
            cur += nums[i] - mid
        if cur >= 0:
            ok = True
        for i in range(k, len(nums)):
            cur += nums[i] - mid
            prev += nums[i - k] - mid
            min_prev = min(min_prev, prev)
            if cur - min_prev >= 0:
                ok = True
        if ok:
            lo = mid
        else:
            hi = mid
    return lo
