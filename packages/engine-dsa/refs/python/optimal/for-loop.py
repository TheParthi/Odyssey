from typing import Any, List, Optional
from collections import deque
import heapq

def solve(low: int, high: int) -> int:
    count = high - low + 1
    return (low + high) * count // 2
