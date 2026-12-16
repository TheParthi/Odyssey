from typing import List


def solve(n: int, edges: List[List[int]], start: str, target: str) -> List[int]:
    m = len(edges)
    best = None
    for mask in range(1 << m):
        flip = [0] * n
        picked = []
        for e in range(m):
            if (mask >> e) & 1:
                flip[edges[e][0]] ^= 1
                flip[edges[e][1]] ^= 1
                picked.append(e)
        ok = True
        for v in range(n):
            if (int(start[v]) ^ flip[v]) != int(target[v]):
                ok = False
                break
        if ok and (best is None or len(picked) < len(best)):
            best = picked
    return [-1] if best is None else best
