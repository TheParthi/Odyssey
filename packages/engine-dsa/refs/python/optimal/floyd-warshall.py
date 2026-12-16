from typing import Any, List, Optional

def solve(matrix: List[List[int]]) -> List[List[int]]:
    n = len(matrix)
    INF = float('inf')
    d = [[INF if x == -1 else x for x in row] for row in matrix]
    for k in range(n):
        dk = d[k]
        for i in range(n):
            di = d[i]
            dik = di[k]
            for j in range(n):
                if dik + dk[j] < di[j]:
                    di[j] = dik + dk[j]
    return [[-1 if x == INF else x for x in row] for row in d]
