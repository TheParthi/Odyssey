from typing import Any, List, Optional
from collections import deque
import heapq

def solve(arr: List[int]) -> List[int]:
    left, right = 0, len(arr) - 1
    while left < right:
        arr[left], arr[right] = arr[right], arr[left]
        left += 1
        right -= 1
    return arr
