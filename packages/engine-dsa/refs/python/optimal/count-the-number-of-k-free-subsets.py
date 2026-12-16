from typing import List


def solve(nums: List[int], k: int) -> int:
    a = sorted(nums, key=lambda x: (x % k, x))
    total = 1
    inc, exc = 0, 1
    for i in range(len(a)):
        if i > 0 and a[i] - a[i - 1] == k:
            inc, exc = exc, inc + exc
        else:
            total *= inc + exc
            inc, exc = 1, 1
    return total * (inc + exc)
