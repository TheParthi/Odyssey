import heapq
from typing import List


def solve(nums: List[int], queries: List[Query]) -> List[int]:
    memo = {}

    def chain_length(v):
        if v in memo:
            return memo[v]
        x = v
        length = 0
        while x > 2:
            count = 0
            d = 1
            while d * d <= x:
                if x % d == 0:
                    count += 1 if d * d == x else 2
                d += 1
            x = count
            length += 1
        memo[v] = length
        return length

    heap = [(-chain_length(v), v) for v in nums]
    heapq.heapify(heap)
    out = []
    for q in queries:
        if q.op == '+':
            heapq.heappush(heap, (-chain_length(q.a1), q.a1))
        elif q.op == '?':
            out.append(heap[0][1])
        else:
            heapq.heappop(heap)
    return out
