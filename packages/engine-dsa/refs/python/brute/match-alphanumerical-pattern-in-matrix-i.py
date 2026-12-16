from typing import Any, List, Optional


def _fits(board, pattern, i, j):
    c = len(pattern[0])
    cells = len(pattern) * c
    for a in range(cells):
        p = pattern[a // c][a % c]
        d = board[i + a // c][j + a % c]
        if p <= '9' and int(p) != d:
            return False
        for b in range(a + 1, cells):
            q = pattern[b // c][b % c]
            e = board[i + b // c][j + b % c]
            if (p == q) != (d == e):
                return False
    return True


def solve(board: List[List[int]], pattern: List[str]) -> List[int]:
    r = len(pattern)
    c = len(pattern[0])
    for i in range(len(board) - r + 1):
        for j in range(len(board[0]) - c + 1):
            if _fits(board, pattern, i, j):
                return [i, j]
    return [-1, -1]
