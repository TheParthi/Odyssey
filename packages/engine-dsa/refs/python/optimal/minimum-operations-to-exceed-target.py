import heapq
from typing import List


def solve(nums: List[int], target: int) -> int:
    heap = list(nums)
    heapq.heapify(heap)
    ops = 0
    while len(heap) >= 2 and heap[0] < target:
        x = heapq.heappop(heap)
        y = heapq.heappop(heap)
        heapq.heappush(heap, 2 * x + y)
        ops += 1
    return -1 if heap[0] < target else ops
