from typing import List


def solve(nums: List[int]) -> int:
    a = list(nums)
    count = 0
    for i in range(1, len(a) - 1):
        if a[i] == 0 and a[i - 1] == 1 and a[i + 1] == 1:
            a[i + 1] = 0
            count += 1
    return count
