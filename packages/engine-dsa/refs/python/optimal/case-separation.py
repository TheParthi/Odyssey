from typing import Any, List, Optional
from collections import deque
import heapq

def solve(s: str) -> int:
    cost = sum(1 for ch in s if ch < 'a')
    best = cost
    for ch in s:
        cost += 1 if ch >= 'a' else -1
        best = min(best, cost)
    return best
