import heapq
from typing import List


def solve(nums: List[int], k: int) -> int:
    count = {}
    heap = []  # (-count, value): highest count first, then smaller value
    total = 0
    for i, x in enumerate(nums):
        count[x] = count.get(x, 0) + 1
        heapq.heappush(heap, (-count[x], x))
        if i >= k:
            out = nums[i - k]
            count[out] -= 1
            if count[out] > 0:
                heapq.heappush(heap, (-count[out], out))
        if i >= k - 1:
            while -heap[0][0] != count.get(heap[0][1], 0):
                heapq.heappop(heap)
            total += -heap[0][0] * heap[0][1]
    return total
