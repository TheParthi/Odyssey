import heapq
from typing import List


def solve(arr: List[List[int]]) -> List[int]:
    heap = [(row[0], r, 0) for r, row in enumerate(arr) if row]
    heapq.heapify(heap)
    out = []
    while heap:
        v, r, i = heapq.heappop(heap)
        out.append(v)
        if i + 1 < len(arr[r]):
            heapq.heappush(heap, (arr[r][i + 1], r, i + 1))
    return out
