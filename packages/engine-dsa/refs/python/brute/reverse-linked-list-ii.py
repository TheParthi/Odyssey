from typing import Any, List, Optional

def solve(values: List[int], left: int, right: int) -> List[int]:
    n = len(values)
    nxt = [i + 1 if i + 1 < n else None for i in range(n)]
    val = values[:]
    stack = []
    pos = 1
    p = 0 if n else None
    while p is not None:
        if left <= pos <= right:
            stack.append(val[p])
        pos += 1
        p = nxt[p]
    pos = 1
    p = 0 if n else None
    while p is not None:
        if left <= pos <= right:
            val[p] = stack.pop()
        pos += 1
        p = nxt[p]
    return val
