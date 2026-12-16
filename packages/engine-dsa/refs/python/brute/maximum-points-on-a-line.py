from typing import List


def solve(points: List[List[int]]) -> int:
    best = 1
    n = len(points)
    for i in range(n):
        for j in range(i + 1, n):
            dx = points[j][0] - points[i][0]
            dy = points[j][1] - points[i][1]
            count = 0
            for k in range(n):
                cross = dx * (points[k][1] - points[i][1]) - dy * (points[k][0] - points[i][0])
                if cross == 0:
                    count += 1
            best = max(best, count)
    return best
