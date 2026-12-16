from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> str:
    adj = [[b if a == k else a for a, b in edges if a == k or b == k] for k in range(n)]
    ecc = []
    D = 0
    for src in range(n):
        d = [-1] * n
        d[src] = 0
        queue = [src]
        h = 0
        while h < len(queue):
            x = queue[h]
            h += 1
            for y in adj[x]:
                if d[y] == -1:
                    d[y] = d[x] + 1
                    queue.append(y)
        ecc.append(max(d))
        D = max(D, ecc[src])
    return ''.join('1' if e == D else '0' for e in ecc)
