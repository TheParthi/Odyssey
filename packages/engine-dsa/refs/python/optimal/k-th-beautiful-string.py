from typing import Any, List, Optional
from collections import deque
import heapq

def solve(n: int, k: int) -> str:
    left = k
    first = n - 2
    while left > n - 1 - first:
        left -= n - 1 - first
        first -= 1
    second = n - left
    chars = ['a'] * n
    chars[first] = 'b'
    chars[second] = 'b'
    return ''.join(chars)
