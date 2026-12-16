import heapq
from typing import Any, List, Optional

def solve(k: int, nums: List[int], adds: List[int]) -> List[int]:
    heap, out = [], []
    for x in nums:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)
    for x in adds:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)
        out.append(heap[0])
    return out
