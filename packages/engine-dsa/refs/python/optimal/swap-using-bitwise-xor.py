from typing import Any, List, Optional
from collections import deque
import heapq

def solve(a: int, b: int) -> List[int]:
    x, y = a, b
    x = x ^ y
    y = x ^ y
    x = x ^ y
    return [x, y]
