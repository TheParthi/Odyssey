from typing import Any, List, Optional
from collections import deque
import heapq

def solve(s: str) -> bool:
    for ch in s:
        if ch in 'aeiou':
            return True
    return False
