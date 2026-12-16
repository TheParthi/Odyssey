from typing import List


def solve(n: int, edges: List[List[int]]) -> List[List[int]]:
    m = len(edges)
    order = sorted(range(m), key=lambda i: edges[i][2])

    def kruskal(skip: int, force: int) -> float:
        root = list(range(n))
        weight = 0
        parts = n
        for k in range(-1, m):
            i = force if k < 0 else order[k]
            if i < 0 or i == skip:
                continue
            a = edges[i][0]
            while root[a] != a:
                a = root[a]
            b = edges[i][1]
            while root[b] != b:
                b = root[b]
            if a == b:
                continue
            root[a] = b
            weight += edges[i][2]
            parts -= 1
            if parts == 1:
                break
        return weight if parts == 1 else float('inf')

    base = kruskal(-1, -1)
    critical: List[int] = []
    pseudo: List[int] = []
    for e in range(m):
        if kruskal(e, -1) > base:
            critical.append(e)
            continue
        if kruskal(-1, e) == base:
            pseudo.append(e)
    return [critical, pseudo]
