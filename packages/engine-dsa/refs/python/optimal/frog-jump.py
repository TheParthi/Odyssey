from typing import Any, List, Optional

def solve(heights: List[int]) -> int:
    prev2 = prev1 = 0
    for i in range(1, len(heights)):
        one = prev1 + abs(heights[i] - heights[i - 1])
        two = prev2 + abs(heights[i] - heights[i - 2]) if i > 1 else float('inf')
        prev2, prev1 = prev1, min(one, two)
    return prev1
