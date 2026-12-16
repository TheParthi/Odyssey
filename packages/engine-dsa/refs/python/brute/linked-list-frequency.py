from typing import Any, List, Optional

def solve(values: List[int]) -> List[int]:
    n = len(values)
    out = []
    for i in range(n):
        seen = False
        for p in range(i):
            if values[p] == values[i]:
                seen = True
        if not seen:
            count = 0
            for q in range(i, n):
                if values[q] == values[i]:
                    count += 1
            out.append(count)
    return out
