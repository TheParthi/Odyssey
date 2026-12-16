import heapq
from typing import List


def solve(blocks: List[int], split: int) -> int:
    heap = list(blocks)
    heapq.heapify(heap)
    while len(heap) > 1:
        heapq.heappop(heap)
        b = heapq.heappop(heap)
        heapq.heappush(heap, b + split)
    return heap[0]
