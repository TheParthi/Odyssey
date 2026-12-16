import heapq
from typing import List


def solve(items: List[List[int]]) -> List[List[int]]:
    heaps = {}
    for sid, score in items:
        h = heaps.setdefault(sid, [])
        heapq.heappush(h, score)
        if len(h) > 5:
            heapq.heappop(h)
    return [[sid, sum(heaps[sid]) // 5] for sid in sorted(heaps)]
