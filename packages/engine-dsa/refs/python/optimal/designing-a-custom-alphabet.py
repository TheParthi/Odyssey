import heapq
from typing import List


def solve(names: List[str]) -> str:
    adj = [[] for _ in range(26)]
    indeg = [0] * 26
    for i in range(len(names) - 1):
        a, b = names[i], names[i + 1]
        p = 0
        while p < len(a) and p < len(b) and a[p] == b[p]:
            p += 1
        if p == len(b):
            return ""
        if p < len(a):
            x, y = ord(a[p]) - 97, ord(b[p]) - 97
            adj[x].append(y)
            indeg[y] += 1
    ready = [c for c in range(26) if indeg[c] == 0]
    heapq.heapify(ready)
    order = []
    while ready:
        c = heapq.heappop(ready)
        order.append(chr(97 + c))
        for y in adj[c]:
            indeg[y] -= 1
            if indeg[y] == 0:
                heapq.heappush(ready, y)
    return "".join(order) if len(order) == 26 else ""
