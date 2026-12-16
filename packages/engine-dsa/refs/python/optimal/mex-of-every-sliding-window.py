import heapq
from typing import List


def solve(nums: List[int], k: int) -> List[int]:
    cnt = [0] * (k + 1)
    heap = list(range(k + 1))
    res = []
    for r in range(len(nums)):
        if nums[r] <= k:
            cnt[nums[r]] += 1
        if r >= k and nums[r - k] <= k:
            cnt[nums[r - k]] -= 1
            if cnt[nums[r - k]] == 0:
                heapq.heappush(heap, nums[r - k])
        if r >= k - 1:
            while cnt[heap[0]] > 0:
                heapq.heappop(heap)
            res.append(heap[0])
    return res
