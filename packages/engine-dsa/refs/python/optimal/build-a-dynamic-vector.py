from typing import Any, List, Optional
from collections import deque
import heapq

def solve(nums: List[int]) -> str:
    capacity = 1
    size = 0
    data = [0] * capacity
    for x in nums:
        if size == capacity:
            capacity *= 2
            bigger = [0] * capacity
            for k in range(size):
                bigger[k] = data[k]
            data = bigger
        data[size] = x
        size += 1
    return ' '.join(str(v) for v in data[:size])
