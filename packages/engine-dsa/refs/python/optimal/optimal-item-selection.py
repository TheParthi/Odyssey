from typing import Any, List, Optional
from collections import deque
import heapq

def solve(n: int, w: int, weights: List[int], values: List[int]) -> int:
    total = sum(values)
    least = [w + 1] * (total + 1)
    least[0] = 0
    top = 0
    for i in range(n):
        top += values[i]
        vi, wi = values[i], weights[i]
        for v in range(top, vi - 1, -1):
            cand = least[v - vi] + wi
            if cand < least[v]:
                least[v] = cand
    for v in range(total, -1, -1):
        if least[v] <= w:
            return v
    return 0
