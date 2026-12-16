import heapq
from typing import List


def solve(k: int, w: int, profits: List[int], capital: List[int]) -> int:
    idx = sorted(range(len(profits)), key=lambda i: capital[i])
    heap = []
    p = 0
    for _ in range(k):
        while p < len(idx) and capital[idx[p]] <= w:
            heapq.heappush(heap, -profits[idx[p]])
            p += 1
        if not heap:
            break
        w -= heapq.heappop(heap)
    return w
