from typing import Any, List, Optional

def solve(arr: List[int], start: int, end: int, mod: int) -> int:
    INF = float('inf')
    steps = [INF] * mod
    steps[start] = 0
    changed = True
    while changed:
        changed = False
        for v in range(mod):
            if steps[v] == INF:
                continue
            for a in arr:
                to = (v * a) % mod
                if steps[v] + 1 < steps[to]:
                    steps[to] = steps[v] + 1
                    changed = True
    return -1 if steps[end] == INF else steps[end]
