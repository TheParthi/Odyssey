from typing import Any, List, Optional

def solve(graph: List[List[int]]) -> int:
    n = len(graph)
    for c in range(n):
        ok = True
        for o in range(n):
            if o == c:
                continue
            if graph[c][o] == 1 or graph[o][c] != 1:
                ok = False
                break
        if ok:
            return c
    return -1
