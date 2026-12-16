import heapq
from functools import cmp_to_key
from typing import List


def solve(quality: List[int], wage: List[int], k: int) -> float:
    idx = sorted(range(len(quality)), key=cmp_to_key(lambda a, b: wage[a] * quality[b] - wage[b] * quality[a]))
    heap = []
    total = 0
    best = float('inf')
    for c in idx:
        heapq.heappush(heap, -quality[c])
        total += quality[c]
        if len(heap) > k:
            total += heapq.heappop(heap)
        if len(heap) == k:
            best = min(best, wage[c] / quality[c] * total)
    return best
