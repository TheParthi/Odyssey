from typing import List


def solve(board: List[List[int]]) -> List[List[int]]:
    m, n = len(board), len(board[0])
    while True:
        found = False
        for r in range(m):
            for c in range(n - 2):
                v = abs(board[r][c])
                if v != 0 and abs(board[r][c + 1]) == v and abs(board[r][c + 2]) == v:
                    board[r][c] = board[r][c + 1] = board[r][c + 2] = -v
                    found = True
        for r in range(m - 2):
            for c in range(n):
                v = abs(board[r][c])
                if v != 0 and abs(board[r + 1][c]) == v and abs(board[r + 2][c]) == v:
                    board[r][c] = board[r + 1][c] = board[r + 2][c] = -v
                    found = True
        if not found:
            break
        for c in range(n):
            write = m - 1
            for r in range(m - 1, -1, -1):
                if board[r][c] > 0:
                    board[write][c] = board[r][c]
                    write -= 1
            while write >= 0:
                board[write][c] = 0
                write -= 1
    return board
