from typing import List


def solve(n: int, roads: List[List[int]]) -> int:
    in_tree = [False] * (n + 1)
    dist = [-1] * (n + 1)
    dist[1] = 0
    total = 0
    for _ in range(n):
        pick = -1
        for c in range(1, n + 1):
            if not in_tree[c] and dist[c] >= 0 and (pick == -1 or dist[c] < dist[pick]):
                pick = c
        if pick == -1:
            return -1
        in_tree[pick] = True
        total += dist[pick]
        for a, b, w in roads:
            if a == pick and not in_tree[b] and (dist[b] < 0 or w < dist[b]):
                dist[b] = w
            elif b == pick and not in_tree[a] and (dist[a] < 0 or w < dist[a]):
                dist[a] = w
    return total
