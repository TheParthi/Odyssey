from typing import List


def solve(graph: List[List[int]]) -> int:
    n = len(graph)
    cand = 0
    for i in range(1, n):
        if graph[cand][i] == 1:
            cand = i
    for i in range(n):
        if i != cand and (graph[cand][i] == 1 or graph[i][cand] != 1):
            return -1
    return cand
