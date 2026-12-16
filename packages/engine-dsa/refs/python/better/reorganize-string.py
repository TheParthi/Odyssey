from typing import Any, List, Optional

import heapq


def solve(s: str) -> str:
    count = {}
    for ch in s:
        count[ch] = count.get(ch, 0) + 1
    heap = [(-c, ch) for ch, c in count.items()]
    heapq.heapify(heap)
    out = ''
    while len(heap) >= 2:
        a = heapq.heappop(heap)
        b = heapq.heappop(heap)
        out += a[1] + b[1]
        if -a[0] > 1:
            heapq.heappush(heap, (a[0] + 1, a[1]))
        if -b[0] > 1:
            heapq.heappush(heap, (b[0] + 1, b[1]))
    if len(heap) == 1:
        if -heap[0][0] > 1:
            return ''
        out += heap[0][1]
    return out
