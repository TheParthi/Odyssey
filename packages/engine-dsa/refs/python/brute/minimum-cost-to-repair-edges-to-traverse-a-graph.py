from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]], k: int) -> int:
    for money in sorted(set(e[2] for e in edges)):
        d = [-1] * n
        d[0] = 0
        queue = [0]
        h = 0
        while h < len(queue):
            x = queue[h]
            h += 1
            for u, v, w in edges:
                y = v if u == x else (u if v == x else -1)
                if y != -1 and w <= money and d[y] == -1:
                    d[y] = d[x] + 1
                    queue.append(y)
        if d[n - 1] != -1 and d[n - 1] <= k:
            return money
    return -1
