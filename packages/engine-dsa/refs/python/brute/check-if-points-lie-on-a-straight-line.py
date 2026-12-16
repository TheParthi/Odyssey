from typing import List


def solve(points: List[List[int]]) -> bool:
    n = len(points)
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                cross = ((points[j][0] - points[i][0]) * (points[k][1] - points[i][1])
                         - (points[j][1] - points[i][1]) * (points[k][0] - points[i][0]))
                if cross != 0:
                    return False
    return True
