from typing import Any, List, Optional
from collections import deque
import heapq

def solve(d: int) -> int:
    first = 10 if d == 0 else d
    last = first + 10 * 49
    return (first + last) * 50 // 2
