from typing import List


def solve(workers: List[List[int]], bikes: List[List[int]]) -> List[int]:
    n, m = len(workers), len(bikes)
    max_d = 18
    buckets = [[] for _ in range(max_d + 1)]
    for i in range(n):
        for j in range(m):
            d = abs(workers[i][0] - bikes[j][0]) + abs(workers[i][1] - bikes[j][1])
            buckets[d].append((i, j))
    answer = [-1] * n
    taken = [False] * m
    left = n
    for d in range(max_d + 1):
        if left == 0:
            break
        for wi, bj in buckets[d]:
            if answer[wi] == -1 and not taken[bj]:
                answer[wi] = bj
                taken[bj] = True
                left -= 1
    return answer
