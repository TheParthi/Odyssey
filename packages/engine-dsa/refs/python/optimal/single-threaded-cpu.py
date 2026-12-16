import heapq
from typing import List


def solve(tasks: List[List[int]]) -> List[int]:
    n = len(tasks)
    idx = sorted(range(n), key=lambda i: (tasks[i][0], i))
    ready = []
    order = []
    clock = 1
    p = 0
    while len(order) < n:
        while p < n and tasks[idx[p]][0] <= clock:
            heapq.heappush(ready, (tasks[idx[p]][1], idx[p]))
            p += 1
        if not ready:
            clock = max(clock, tasks[idx[p]][0])
            continue
        d, t = heapq.heappop(ready)
        order.append(t)
        clock += d
    return order
