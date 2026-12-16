import heapq
from collections import Counter
from typing import List


class _Key:
    def __init__(self, c, w):
        self.c, self.w = c, w

    def __lt__(self, o):
        return self.c < o.c if self.c != o.c else self.w > o.w


def solve(words: List[str], k: int) -> List[str]:
    heap = []
    for w, c in Counter(words).items():
        heapq.heappush(heap, _Key(c, w))
        if len(heap) > k:
            heapq.heappop(heap)
    out = []
    while heap:
        out.append(heapq.heappop(heap).w)
    return out[::-1]
