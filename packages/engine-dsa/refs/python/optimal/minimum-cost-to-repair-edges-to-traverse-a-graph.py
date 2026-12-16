from collections import deque
from typing import List


def solve(n: int, edges: List[List[int]], k: int) -> int:
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
        adj[v].append((u, w))
    costs = sorted({e[2] for e in edges})

    def fits(money):
        d = [-1] * n
        d[0] = 0
        q = deque([0])
        while q:
            x = q.popleft()
            for y, w in adj[x]:
                if w <= money and d[y] == -1:
                    d[y] = d[x] + 1
                    q.append(y)
        return d[n - 1] != -1 and d[n - 1] <= k

    lo, hi, ans = 0, len(costs) - 1, -1
    while lo <= hi:
        mid = (lo + hi) // 2
        if fits(costs[mid]):
            ans = costs[mid]
            hi = mid - 1
        else:
            lo = mid + 1
    return ans
