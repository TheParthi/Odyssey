from typing import Any, List, Optional

def solve(adj: List[List[int]]) -> int:
    n = len(adj)
    reach = [row[:] for row in adj]
    for k in range(n):
        rk = reach[k]
        for i in range(n):
            if reach[i][k] != 1:
                continue
            ri = reach[i]
            for j in range(n):
                if rk[j] == 1:
                    ri[j] = 1
    provinces = 0
    for i in range(n):
        first = True
        for j in range(i):
            if reach[i][j] == 1:
                first = False
        if first:
            provinces += 1
    return provinces
