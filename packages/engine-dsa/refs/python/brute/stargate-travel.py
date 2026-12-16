from typing import List


def solve(n: int, stargates: List[List[int]], time: List[List[int]]) -> int:
    best = [-1] * (n + 1)
    best[1] = 0
    for _ in range(1, n):
        for a, b, w in stargates:
            for u, v in ((a, b), (b, a)):
                if best[u] != -1:
                    leave = best[u]
                    while leave in time[u - 1]:
                        leave += 1
                    if best[v] == -1 or leave + w < best[v]:
                        best[v] = leave + w
    return best[n]
