from typing import Any, List, Optional
from collections import deque
import heapq

def solve(arr: List[int]) -> int:
    big = len(arr) + 1
    r, c, g = 0, big, big
    for x in arr:
        nr = 1 + min(r, c, g)
        nc = min(r, g) if x & 1 else big
        ng = min(r, c) if x & 2 else big
        r, c, g = nr, nc, ng
    return min(r, c, g)
