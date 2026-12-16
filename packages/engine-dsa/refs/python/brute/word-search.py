from typing import List


def solve(board: List[str], word: str) -> bool:
    R, C = len(board), len(board[0])
    used = [[False] * C for _ in range(R)]

    def walk(r: int, c: int, path: str) -> bool:
        path += board[r][c]
        if len(path) == len(word):
            return path == word
        used[r][c] = True
        found = False
        for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if y < 0 or y >= R or x < 0 or x >= C or used[y][x]:
                continue
            if walk(y, x, path):
                found = True
        used[r][c] = False
        return found

    for r in range(R):
        for c in range(C):
            if walk(r, c, ''):
                return True
    return False
