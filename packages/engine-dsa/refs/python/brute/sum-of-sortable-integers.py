from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    total = 0
    for k in range(1, n + 1):
        if n % k != 0:
            continue
        prev = 0
        ok = True
        s = 0
        while s < n and ok:
            fits = False
            for r in range(k):
                block = nums[s + r:s + k] + nums[s:s + r]
                up = all(block[t - 1] <= block[t] for t in range(1, k))
                if up and block[0] >= prev:
                    fits = True
                    break
            ok = fits
            prev = max(nums[s:s + k])
            s += k
        if ok:
            total += k
    return total
