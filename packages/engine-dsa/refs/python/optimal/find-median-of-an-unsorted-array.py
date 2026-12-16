import heapq
from typing import List


def solve(arr: List[int]) -> float:
    n = len(arr)
    keep = n // 2 + 1
    heap = []  # max-heap of the keep smallest, negated
    for v in arr:
        if len(heap) < keep:
            heapq.heappush(heap, -v)
        elif v < -heap[0]:
            heapq.heapreplace(heap, -v)
    a = -heapq.heappop(heap)
    if n % 2 == 1:
        return a
    return (a + -heap[0]) / 2
