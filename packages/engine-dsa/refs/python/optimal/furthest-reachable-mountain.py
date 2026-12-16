import heapq
from typing import List


def solve(heights: List[int], drinks: int, ropes: int) -> int:
    heap = []
    spent = 0
    for i in range(len(heights) - 1):
        climb = heights[i + 1] - heights[i]
        if climb <= 0:
            continue
        heapq.heappush(heap, climb)
        if len(heap) > ropes:
            spent += heapq.heappop(heap)
        if spent > drinks:
            return i
    return len(heights) - 1
