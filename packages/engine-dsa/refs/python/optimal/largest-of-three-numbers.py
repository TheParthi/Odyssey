from typing import Any, List, Optional
from collections import deque
import heapq

def solve(A: int, B: int, C: int) -> int:
    best = A
    if B > best:
        best = B
    if C > best:
        best = C
    return best
