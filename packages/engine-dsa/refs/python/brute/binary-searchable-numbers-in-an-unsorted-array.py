from typing import List


def solve(nums: List[int]) -> int:
    count = 0
    n = len(nums)
    for i in range(n):
        ok = True
        for j in range(n):
            if (j < i and nums[j] > nums[i]) or (j > i and nums[j] < nums[i]):
                ok = False
        if ok:
            count += 1
    return count
