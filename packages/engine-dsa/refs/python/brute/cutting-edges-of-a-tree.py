from typing import List


def solve(n: int, edges: List[List[int]]) -> int:
    if n % 2 == 1:
        return -1
    adj: List[List[int]] = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    cuts = 0
    for a, b in edges:
        seen = {a}
        queue = [a]
        h = 0
        while h < len(queue):
            x = queue[h]
            h += 1
            for y in adj[x]:
                if (x == a and y == b) or y in seen:
                    continue
                seen.add(y)
                queue.append(y)
        if len(seen) % 2 == 0:
            cuts += 1
    return cuts
