from typing import Any, List, Optional
from collections import deque
import heapq

def solve(nums: List[int], queries: List[List[int]]) -> List[int]:
    px = [0]
    for x in nums:
        px.append(px[-1] ^ x)
    return [px[b] ^ px[a - 1] for a, b in queries]
