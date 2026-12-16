from typing import Any, List, Optional
from collections import deque
import heapq

def solve(a: int, b: int) -> List[int]:
    path = [b]
    x = b
    while x > a:
        if x % 2 == 0:
            x //= 2
        elif x % 10 == 1:
            x = (x - 1) // 10
        else:
            return []
        path.append(x)
    if x != a:
        return []
    return path[::-1]
