import heapq
from typing import Any, List, Optional

def solve(lists: List[List[int]]) -> List[int]:
    heap = [(lst[0], li, 0) for li, lst in enumerate(lists) if lst]
    heapq.heapify(heap)
    out = []
    while heap:
        value, li, pos = heapq.heappop(heap)
        out.append(value)
        if pos + 1 < len(lists[li]):
            heapq.heappush(heap, (lists[li][pos + 1], li, pos + 1))
    return out
