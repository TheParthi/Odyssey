from typing import Any, List, Optional
from collections import deque
import heapq

def solve(s: str) -> str:
    for i in range(len(s) - 1):
        if s[i] > s[i + 1]:
            return s[:i] + s[i + 1:]
    return s[:-1]
