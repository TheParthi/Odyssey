from typing import Any, List, Optional
from collections import deque
import heapq

def solve(nums: List[int], k: int) -> List[int]:
    cnt = {}
    heap = []
    out = []
    for i, x in enumerate(nums):
        cnt[x] = cnt.get(x, 0) + 1
        heapq.heappush(heap, (-cnt[x], x))
        if i >= k:
            old = nums[i - k]
            cnt[old] -= 1
            if cnt[old] > 0:
                heapq.heappush(heap, (-cnt[old], old))
        if i >= k - 1:
            while -heap[0][0] != cnt.get(heap[0][1], 0):
                heapq.heappop(heap)
            out.append(heap[0][1])
    return out
