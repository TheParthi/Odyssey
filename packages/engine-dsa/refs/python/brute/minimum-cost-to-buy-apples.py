from typing import List


def solve(n: int, roads: List[List[int]], appleCost: List[int], k: int) -> List[int]:
    INF = float('inf')
    dist = [[INF] * n for _ in range(n)]
    for i in range(n):
        dist[i][i] = 0
    for a, b, c in roads:
        dist[a][b] = c
        dist[b][a] = c
    for via in range(n):
        dv = dist[via]
        for i in range(n):
            di = dist[i]
            div = di[via]
            if div == INF:
                continue
            for j in range(n):
                if div + dv[j] < di[j]:
                    di[j] = div + dv[j]
    answer = []
    for i in range(n):
        best = INF
        for j in range(n):
            best = min(best, appleCost[j] + (k + 1) * dist[i][j])
        answer.append(best)
    return answer
