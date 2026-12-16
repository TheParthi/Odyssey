from typing import List


def solve(workers: List[List[int]], bikes: List[List[int]]) -> List[int]:
    n, m = len(workers), len(bikes)
    answer = [-1] * n
    taken = [False] * m
    for _ in range(n):
        best_d = float('inf')
        best_i = best_j = -1
        for i in range(n):
            if answer[i] != -1:
                continue
            for j in range(m):
                if taken[j]:
                    continue
                d = abs(workers[i][0] - bikes[j][0]) + abs(workers[i][1] - bikes[j][1])
                if d < best_d:
                    best_d, best_i, best_j = d, i, j
        answer[best_i] = best_j
        taken[best_j] = True
    return answer
