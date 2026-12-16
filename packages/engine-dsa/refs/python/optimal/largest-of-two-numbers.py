from typing import Any, List, Optional
from collections import deque
import heapq

def solve(A: int, B: int) -> str:
    if A == B:
        return 'Equal'
    return str(A) if A > B else str(B)
