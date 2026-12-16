from typing import Any, List, Optional

def solve(stones: List[int]) -> int:
    left = stones[:]
    while len(left) > 1:
        left.sort()
        y = left.pop()
        x = left.pop()
        if y > x:
            left.append(y - x)
    return left[0] if len(left) == 1 else 0
