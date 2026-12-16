from typing import Any, List, Optional

def solve(queries: List[Query]) -> List[int]:
    out = []
    for q in queries:
        kind, n = q.op, q.a1
        ticks = 0
        if kind == "A":
            for i in range(1, n + 1):
                ticks += 1
        elif kind == "B":
            for i in range(1, n + 1):
                for j in range(1, i + 1):
                    ticks += 1
        elif kind == "C":
            i = 1
            while i <= n:
                ticks += 1
                i = 2 * i
        else:
            for i in range(1, n + 1):
                j = 1
                while j <= n:
                    ticks += 1
                    j = 2 * j
        out.append(ticks)
    return out
