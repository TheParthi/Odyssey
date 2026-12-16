from typing import List


def solve(n: int, relations: List[List[int]]) -> int:
    indeg = [0] * (n + 1)
    nxt = [[] for _ in range(n + 1)]
    for a, b in relations:
        nxt[a].append(b)
        indeg[b] += 1
    level = [c for c in range(1, n + 1) if indeg[c] == 0]
    sem = taken = 0
    while level:
        sem += 1
        taken += len(level)
        up = []
        for c in level:
            for b in nxt[c]:
                indeg[b] -= 1
                if indeg[b] == 0:
                    up.append(b)
        level = up
    return sem if taken == n else -1
