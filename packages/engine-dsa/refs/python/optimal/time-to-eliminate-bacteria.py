import heapq
from typing import List


def solve(timeReq: List[int], splitTime: int) -> int:
    heap = list(timeReq)
    heapq.heapify(heap)
    while len(heap) > 1:
        heapq.heappop(heap)
        slow = heapq.heappop(heap)
        heapq.heappush(heap, slow + splitTime)
    return heap[0]
