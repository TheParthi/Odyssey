from typing import List


def solve(board: List[List[int]]) -> List[List[int]]:
    m = len(board)
    n = len(board[0])
    while True:
        crush = [[False] * n for _ in range(m)]
        found = False
        for r in range(m):
            for c in range(n):
                v = board[r][c]
                if v == 0:
                    continue
                if c + 2 < n and board[r][c + 1] == v and board[r][c + 2] == v:
                    crush[r][c] = crush[r][c + 1] = crush[r][c + 2] = True
                    found = True
                if r + 2 < m and board[r + 1][c] == v and board[r + 2][c] == v:
                    crush[r][c] = crush[r + 1][c] = crush[r + 2][c] = True
                    found = True
        if not found:
            break
        for r in range(m):
            for c in range(n):
                if crush[r][c]:
                    board[r][c] = 0
        moved = True
        while moved:
            moved = False
            for r in range(m - 1, 0, -1):
                for c in range(n):
                    if board[r][c] == 0 and board[r - 1][c] != 0:
                        board[r][c] = board[r - 1][c]
                        board[r - 1][c] = 0
                        moved = True
    return board
