from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    total = 0
    for k in range(1, n + 1):
        if n % k:
            continue
        ok = True
        prev_max = 0
        s = 0
        while s < n and ok:
            drops = 0
            lo = hi = nums[s]
            for j in range(k):
                a = nums[s + j]
                b = nums[s + (j + 1) % k]
                if a > b:
                    drops += 1
                lo = min(lo, a)
                hi = max(hi, a)
            if drops > 1 or lo < prev_max:
                ok = False
            prev_max = hi
            s += k
        if ok:
            total += k
    return total
