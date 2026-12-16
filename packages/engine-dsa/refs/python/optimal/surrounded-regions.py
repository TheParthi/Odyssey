from typing import Any, List, Optional

def solve(board: List[List[str]]) -> List[List[str]]:
    rows, cols = len(board), len(board[0])
    b = [row[:] for row in board]
    safe = [[False] * cols for _ in range(rows)]
    stack = []
    for r in range(rows):
        for c in range(cols):
            edge = r == 0 or c == 0 or r == rows - 1 or c == cols - 1
            if edge and b[r][c] == 'O':
                safe[r][c] = True
                stack.append((r, c))
    while stack:
        r, c = stack.pop()
        for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= y < rows and 0 <= x < cols and b[y][x] == 'O' and not safe[y][x]:
                safe[y][x] = True
                stack.append((y, x))
    for r in range(rows):
        for c in range(cols):
            if b[r][c] == 'O' and not safe[r][c]:
                b[r][c] = 'X'
    return b
