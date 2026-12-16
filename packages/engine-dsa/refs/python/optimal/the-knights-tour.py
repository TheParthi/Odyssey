import sys
from typing import List


def solve(m: int, n: int, r: int, c: int) -> List[List[int]]:
    sys.setrecursionlimit(10000)
    dr = [-2, -1, 2, 1, -2, 1, 2, -1]
    dc = [-1, 2, 1, -2, 1, 2, -1, -2]
    board = [[-1] * n for _ in range(m)]
    found = [False]

    def visit(x, y, step):
        board[x][y] = step
        if step == m * n - 1:
            found[0] = True
            return
        for k in range(8):
            if found[0]:
                break
            nx, ny = x + dr[k], y + dc[k]
            if 0 <= nx < m and 0 <= ny < n and board[nx][ny] == -1:
                visit(nx, ny, step + 1)
        if not found[0]:
            board[x][y] = -1

    visit(r, c, 0)
    return board if found[0] else []
