from collections import deque
from typing import List


def solve(nums: List[int], sequences: List[List[int]]) -> bool:
    n = len(nums)
    nxt = [[] for _ in range(n + 1)]
    indeg = [0] * (n + 1)
    for s in sequences:
        for p in range(1, len(s)):
            nxt[s[p - 1]].append(s[p])
            indeg[s[p]] += 1
    q = deque(v for v in range(1, n + 1) if indeg[v] == 0)
    while q:
        if len(q) > 1:
            return False
        v = q.popleft()
        for w in nxt[v]:
            indeg[w] -= 1
            if indeg[w] == 0:
                q.append(w)
    return True
