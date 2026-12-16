import heapq
from typing import List


def solve(nums: List[int]) -> int:
    def cost(arr):
        heap = []  # max-heap, negated
        ops = 0
        for x in arr:
            heapq.heappush(heap, -x)
            if -heap[0] > x:
                ops += -heap[0] - x
                heapq.heapreplace(heap, -x)
        return ops

    return min(cost(nums), cost(nums[::-1]))
