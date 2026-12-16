from typing import Any, List, Optional
from collections import deque
import heapq

def solve(nums: List[int]) -> str:
    a = sorted(nums, reverse=True)
    diff = 0
    for i, x in enumerate(a):
        if i % 2 == 0 and x % 2 == 0:
            diff += x
        elif i % 2 == 1 and x % 2 == 1:
            diff -= x
    if diff > 0:
        return 'First'
    if diff < 0:
        return 'Second'
    return 'Draw'
