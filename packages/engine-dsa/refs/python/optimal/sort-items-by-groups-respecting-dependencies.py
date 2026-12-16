import heapq
from typing import List


def solve(n: int, m: int, group: List[int], beforeItems: List[List[int]]) -> List[int]:
    gid = [m + i if g == -1 else g for i, g in enumerate(group)]
    G = m + n
    item_in = [0] * n
    group_in = [0] * G
    item_out = [[] for _ in range(n)]
    group_out = [[] for _ in range(G)]
    for v in range(n):
        for u in beforeItems[v]:
            if gid[u] == gid[v]:
                item_out[u].append(v)
                item_in[v] += 1
            else:
                group_out[gid[u]].append(gid[v])
                group_in[gid[v]] += 1
    size = [0] * G
    INF = float('inf')
    key = [INF] * G
    members = [[] for _ in range(G)]
    for v in range(n):
        size[gid[v]] += 1
        members[gid[v]].append(v)
        if item_in[v] == 0:
            key[gid[v]] = min(key[gid[v]], v)
    ready_g = [(key[x], x) for x in range(G) if size[x] > 0 and group_in[x] == 0]
    heapq.heapify(ready_g)
    order = []
    while ready_g:
        _, g = heapq.heappop(ready_g)
        ready = [i for i in members[g] if item_in[i] == 0]
        heapq.heapify(ready)
        done = 0
        while ready:
            v = heapq.heappop(ready)
            order.append(v)
            done += 1
            for w in item_out[v]:
                item_in[w] -= 1
                if item_in[w] == 0:
                    heapq.heappush(ready, w)
        if done < size[g]:
            return []
        for h in group_out[g]:
            group_in[h] -= 1
            if group_in[h] == 0:
                heapq.heappush(ready_g, (key[h], h))
    return order if len(order) == n else []
