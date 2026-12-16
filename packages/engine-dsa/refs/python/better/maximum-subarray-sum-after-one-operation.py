from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    left = [0] * n
    right = [0] * n
    for i in range(1, n):
        left[i] = max(0, left[i - 1] + nums[i - 1])
    for i in range(n - 2, -1, -1):
        right[i] = max(0, right[i + 1] + nums[i + 1])
    return max(left[i] + nums[i] * nums[i] + right[i] for i in range(n))
