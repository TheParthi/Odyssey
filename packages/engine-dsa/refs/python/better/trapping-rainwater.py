from typing import Any, List, Optional

def solve(height: List[int]) -> int:
    n = len(height)
    left_max = [0] * n
    right_max = [0] * n
    for i in range(n):
        left_max[i] = max(left_max[i - 1] if i > 0 else 0, height[i])
    for i in range(n - 1, -1, -1):
        right_max[i] = max(right_max[i + 1] if i < n - 1 else 0, height[i])
    water = 0
    for i in range(n):
        water += min(left_max[i], right_max[i]) - height[i]
    return water
