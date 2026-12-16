import heapq
from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> List[int]:
    heap, out = [], []
    for x in nums:
        heapq.heappush(heap, x)
        if len(heap) > k:
            out.append(heapq.heappop(heap))
    while heap:
        out.append(heapq.heappop(heap))
    return out
