from typing import Any, List, Optional
from collections import deque
import heapq

def solve(N: int) -> str:
    return 'Even' if (N & 1) == 0 else 'Odd'
