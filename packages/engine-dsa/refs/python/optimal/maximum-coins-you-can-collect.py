from typing import Any, List, Optional
from collections import deque
import heapq

def solve(piles: List[int]) -> int:
    a = sorted(piles)
    return sum(a[i] for i in range(len(a) // 3, len(a), 2))
