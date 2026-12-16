import heapq
from typing import Any, List, Optional

def solve(nums1: List[int], nums2: List[int], k: int) -> List[int]:
    a = sorted(nums1, reverse=True)
    b = sorted(nums2, reverse=True)
    heap = [(-(a[0] + b[0]), 0, 0)]
    seen = {(0, 0)}
    out = []
    while len(out) < k:
        neg, i, j = heapq.heappop(heap)
        out.append(-neg)
        for x, y in ((i + 1, j), (i, j + 1)):
            if x < len(a) and y < len(b) and (x, y) not in seen:
                seen.add((x, y))
                heapq.heappush(heap, (-(a[x] + b[y]), x, y))
    return out
