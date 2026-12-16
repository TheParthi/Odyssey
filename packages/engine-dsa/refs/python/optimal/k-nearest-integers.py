import heapq
from typing import List


def solve(arr: List[int], k: int, x: int) -> List[int]:
    heap = []  # max-heap on (distance, value) via negation
    for v in arr:
        heapq.heappush(heap, (-abs(v - x), -v))
        if len(heap) > k:
            heapq.heappop(heap)
    return sorted(-e[1] for e in heap)
