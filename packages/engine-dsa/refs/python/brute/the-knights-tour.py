import sys
from typing import List


def solve(m: int, n: int, r: int, c: int) -> List[List[int]]:
    sys.setrecursionlimit(10000)
    dr = [-2, -1, 2, 1, -2, 1, 2, -1]
    dc = [-1, 2, 1, -2, 1, 2, -1, -2]
    board = [[-1] * n for _ in range(m)]
    tour = []

    def visit(x: int, y: int, step: int) -> None:
        board[x][y] = step
        if step == m * n - 1 and not tour:
            tour.extend(row[:] for row in board)
        for k in range(8):
            nx, ny = x + dr[k], y + dc[k]
            if 0 <= nx < m and 0 <= ny < n and board[nx][ny] == -1:
                visit(nx, ny, step + 1)
        board[x][y] = -1

    visit(r, c, 0)
    return tour
