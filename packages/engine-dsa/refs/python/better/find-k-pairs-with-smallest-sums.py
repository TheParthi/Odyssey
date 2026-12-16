from typing import Any, List, Optional

import heapq


def solve(nums1: List[int], nums2: List[int], k: int) -> List[List[int]]:
    n2 = len(nums2)
    heap = []
    for i in range(len(nums1)):
        for j in range(n2):
            item = (nums1[i] + nums2[j], i * n2 + j)
            if len(heap) < k:
                heapq.heappush(heap, (-item[0], -item[1]))
            elif item < (-heap[0][0], -heap[0][1]):
                heapq.heapreplace(heap, (-item[0], -item[1]))
    out = []
    while heap:
        _, idx = heapq.heappop(heap)
        idx = -idx
        out.append([nums1[idx // n2], nums2[idx % n2]])
    out.reverse()
    return out
