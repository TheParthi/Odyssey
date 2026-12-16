from typing import List


def solve(workers: List[List[int]], bikes: List[List[int]]) -> List[int]:
    n, m = len(workers), len(bikes)
    pairs = []
    for i in range(n):
        for j in range(m):
            pairs.append((abs(workers[i][0] - bikes[j][0]) + abs(workers[i][1] - bikes[j][1]), i, j))
    pairs.sort()
    answer = [-1] * n
    taken = [False] * m
    left = n
    for _, i, j in pairs:
        if left == 0:
            break
        if answer[i] == -1 and not taken[j]:
            answer[i] = j
            taken[j] = True
            left -= 1
    return answer
