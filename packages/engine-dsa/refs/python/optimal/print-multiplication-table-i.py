from typing import Any, List, Optional
from collections import deque
import heapq

def solve(ns: List[int]) -> str:
    lines = []
    for n in ns:
        row = []
        multiple = 0
        for _ in range(10):
            multiple += n
            row.append(str(multiple))
        lines.append(' '.join(row))
    return '\n'.join(lines)
