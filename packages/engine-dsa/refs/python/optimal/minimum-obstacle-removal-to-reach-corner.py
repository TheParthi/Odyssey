from collections import deque
from typing import List


def solve(grid: List[List[int]]) -> int:
    R, C = len(grid), len(grid[0])
    INF = float('inf')
    dist = [[INF] * C for _ in range(R)]
    dist[0][0] = 0
    dq = deque([(0, 0)])
    while dq:
        r, c = dq.popleft()
        for a, b in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if 0 <= a < R and 0 <= b < C:
                w = grid[a][b]
                if dist[r][c] + w < dist[a][b]:
                    dist[a][b] = dist[r][c] + w
                    if w == 0:
                        dq.appendleft((a, b))
                    else:
                        dq.append((a, b))
    return dist[R - 1][C - 1]
