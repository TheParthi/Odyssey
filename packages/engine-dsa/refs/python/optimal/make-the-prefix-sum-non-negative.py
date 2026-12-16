import heapq
from typing import List


def solve(nums: List[int]) -> int:
    heap = []
    total = 0
    moves = 0
    for v in nums:
        total += v
        if v < 0:
            heapq.heappush(heap, v)
        if total < 0:
            total -= heapq.heappop(heap)
            moves += 1
    return moves
