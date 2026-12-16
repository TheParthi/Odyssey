from typing import Any, List, Optional
from collections import deque
import heapq

def solve(n: int, m: int) -> List[int]:
    big = n - m + 1
    high = big * (big - 1) // 2
    q, r = divmod(n, m)
    low = r * (q + 1) * q // 2 + (m - r) * q * (q - 1) // 2
    return [low, high]
