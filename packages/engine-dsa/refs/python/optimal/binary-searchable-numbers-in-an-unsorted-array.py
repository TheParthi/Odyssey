from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    ok = [True] * n
    max_left = float('-inf')
    for i in range(n):
        if nums[i] < max_left:
            ok[i] = False
        max_left = max(max_left, nums[i])
    min_right = float('inf')
    count = 0
    for i in range(n - 1, -1, -1):
        if nums[i] > min_right:
            ok[i] = False
        min_right = min(min_right, nums[i])
        if ok[i]:
            count += 1
    return count
