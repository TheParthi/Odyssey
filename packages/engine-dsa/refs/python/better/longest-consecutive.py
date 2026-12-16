from typing import List


def solve(nums: List[int]) -> int:
    a = sorted(nums)
    best = length = 1
    for i in range(1, len(a)):
        if a[i] == a[i - 1]:
            continue
        length = length + 1 if a[i] == a[i - 1] + 1 else 1
        best = max(best, length)
    return best
