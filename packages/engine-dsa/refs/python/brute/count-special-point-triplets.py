from typing import List


def solve(points: List[List[int]]) -> int:
    n = len(points)
    count = 0
    for i in range(n):
        for j in range(n):
            for k in range(n):
                if i != j and i != k and j != k:
                    dj = (points[j][0] - points[i][0]) ** 2 + (points[j][1] - points[i][1]) ** 2
                    dk = (points[k][0] - points[i][0]) ** 2 + (points[k][1] - points[i][1]) ** 2
                    if dj == dk:
                        count += 1
    return count
