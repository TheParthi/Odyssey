from typing import Any, List, Optional
from collections import deque
import heapq

def solve(N: int) -> int:
    n, total = N, 0
    while n > 0:
        total += n % 10
        n //= 10
    return total
