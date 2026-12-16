from collections import deque
from typing import List


def solve(n: int, logs: List[List[int]]) -> int:
    order = sorted(logs, key=lambda l: l[0])
    adj = [[] for _ in range(n)]
    for time, a, b in order:
        adj[a].append(b)
        adj[b].append(a)
        seen = [False] * n
        seen[0] = True
        queue = deque([0])
        count = 1
        while queue:
            x = queue.popleft()
            for y in adj[x]:
                if not seen[y]:
                    seen[y] = True
                    count += 1
                    queue.append(y)
        if count == n:
            return time
    return -1
