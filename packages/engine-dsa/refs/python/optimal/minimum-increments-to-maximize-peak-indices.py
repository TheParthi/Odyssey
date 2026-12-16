from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    cost = [0] * n
    for i in range(1, n - 1):
        cost[i] = max(0, max(nums[i - 1], nums[i + 1]) + 1 - nums[i])
    if n % 2 == 1:
        return sum(cost[i] for i in range(1, n - 1, 2))
    right = sum(cost[i] for i in range(2, n - 1, 2))
    best = right
    left = 0
    for i in range(1, n - 2, 2):
        left += cost[i]
        right -= cost[i + 1]
        best = min(best, left + right)
    return best
