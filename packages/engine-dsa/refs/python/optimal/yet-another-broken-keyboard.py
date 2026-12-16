from typing import Any, List, Optional
from collections import deque
import heapq

def solve(s: str, keys: List[str]) -> int:
    ok = set(keys)
    run = count = 0
    for ch in s:
        run = run + 1 if ch in ok else 0
        count += run
    return count
