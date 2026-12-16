from typing import Any, List, Optional
from collections import deque
import heapq

def solve(arr: List[int]) -> int:
    top = max(arr)
    pts = [0] * (top + 1)
    for x in arr:
        pts[x] += x
    prev = cur = 0
    for v in range(1, top + 1):
        prev, cur = cur, max(cur, prev + pts[v])
    return cur
