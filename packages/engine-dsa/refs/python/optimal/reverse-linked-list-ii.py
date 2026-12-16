from typing import List


def solve(values: List[int], left: int, right: int) -> List[int]:
    n = len(values)
    nxt = [i + 1 if i + 1 < n else None for i in range(n)]
    nxt.append(0)
    before = n
    for _ in range(1, left):
        before = nxt[before]
    first = nxt[before]
    for _ in range(right - left):
        moved = nxt[first]
        nxt[first] = nxt[moved]
        nxt[moved] = nxt[before]
        nxt[before] = moved
    out = []
    q = nxt[n]
    while q is not None:
        out.append(values[q])
        q = nxt[q]
    return out
