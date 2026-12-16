import heapq
from typing import List


def solve(transactions: List[int]) -> int:
    heap = []
    balance = count = 0
    for t in transactions:
        balance += t
        count += 1
        if t < 0:
            heapq.heappush(heap, t)
        if balance < 0:
            balance -= heapq.heappop(heap)
            count -= 1
    return count
