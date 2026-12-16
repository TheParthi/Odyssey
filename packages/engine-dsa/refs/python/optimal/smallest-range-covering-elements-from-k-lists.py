import heapq
from typing import List


def solve(lists: List[List[int]]) -> List[int]:
    heap = [(l[0], r, 0) for r, l in enumerate(lists)]
    heapq.heapify(heap)
    hi = max(l[0] for l in lists)
    best = None
    while True:
        lo, r, i = heapq.heappop(heap)
        if best is None or hi - lo < best[1] - best[0]:
            best = [lo, hi]
        if i + 1 == len(lists[r]):
            break
        heapq.heappush(heap, (lists[r][i + 1], r, i + 1))
        hi = max(hi, lists[r][i + 1])
    return best
