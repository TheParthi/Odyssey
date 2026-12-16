from typing import List


def solve(nums: List[int], k: int) -> int:
    a = nums[:]
    flips = 0
    for i in range(len(a)):
        if a[i] == 0:
            if i + k > len(a):
                return -1
            for j in range(i, i + k):
                a[j] = 1 - a[j]
            flips += 1
    return flips
