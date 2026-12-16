from typing import Any, List, Optional

def solve(nums: List[int], costs: List[int]) -> int:
    n = len(nums)
    best = [float("inf")] * n
    best[0] = 0
    for i in range(n):
        tallest = float("-inf")
        lowest = float("inf")
        for j in range(i + 1, n):
            up = nums[i] <= nums[j] and tallest < nums[i]
            down = nums[i] > nums[j] and lowest >= nums[i]
            if up or down:
                best[j] = min(best[j], best[i] + costs[j])
            tallest = max(tallest, nums[j])
            lowest = min(lowest, nums[j])
    return best[n - 1]
