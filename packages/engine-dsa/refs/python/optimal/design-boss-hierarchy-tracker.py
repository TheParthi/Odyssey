from typing import List


def solve(n: int, ops: List["Op"]) -> List[int]:
    parent = list(range(n + 1))
    dist = [0] * (n + 1)
    out = []

    def find(x):
        path = []
        while parent[x] != x:
            path.append(x)
            x = parent[x]
        top = x
        # compress from the node nearest the root downward
        for v in reversed(path):
            p = parent[v]
            if p != top:
                dist[v] += dist[p]
            parent[v] = top
        return top

    for o in ops:
        if o.op == 'join':
            parent[o.a1] = o.a2
            dist[o.a1] = 1
        else:
            find(o.a1)
            out.append(dist[o.a1])
    return out
