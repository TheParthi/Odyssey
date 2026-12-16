from collections import deque
from typing import List


def solve(favorite: List[int]) -> int:
    n = len(favorite)
    indeg = [0] * n
    for f in favorite:
        indeg[f] += 1
    depth = [0] * n
    queue = deque(i for i in range(n) if indeg[i] == 0)
    while queue:
        u = queue.popleft()
        v = favorite[u]
        depth[v] = max(depth[v], depth[u] + 1)
        indeg[v] -= 1
        if indeg[v] == 0:
            queue.append(v)
    big_cycle = 0
    pairs = 0
    for i in range(n):
        if indeg[i] == 0:
            continue
        length = 0
        cur = i
        while indeg[cur] > 0:
            indeg[cur] = 0
            length += 1
            cur = favorite[cur]
        if length == 2:
            pairs += 2 + depth[i] + depth[favorite[i]]
        else:
            big_cycle = max(big_cycle, length)
    return max(big_cycle, pairs)
