from typing import List


def solve(values: List[int]) -> List[int]:
    n = len(values)
    nxt = [i + 1 if i + 1 < n else None for i in range(n)]
    nxt.append(0 if n > 0 else None)
    prev = n
    while nxt[prev] is not None and nxt[nxt[prev]] is not None:
        a = nxt[prev]
        b = nxt[a]
        nxt[a] = nxt[b]
        nxt[b] = a
        nxt[prev] = b
        prev = a
    out = []
    q = nxt[n]
    while q is not None:
        out.append(values[q])
        q = nxt[q]
    return out
