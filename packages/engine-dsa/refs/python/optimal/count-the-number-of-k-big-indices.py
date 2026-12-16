from typing import List


def solve(nums: List[int], k: int) -> int:
    n = len(nums)
    left = [0] * (n + 1)
    right = [0] * (n + 1)
    count = 0
    for x in nums:
        j = x
        while j <= n:
            right[j] += 1
            j += j & -j
    for x in nums:
        j = x
        while j <= n:
            right[j] -= 1
            j += j & -j
        ll = rl = 0
        j = x - 1
        while j > 0:
            ll += left[j]
            rl += right[j]
            j -= j & -j
        if ll >= k and rl >= k:
            count += 1
        j = x
        while j <= n:
            left[j] += 1
            j += j & -j
    return count
