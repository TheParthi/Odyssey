from typing import Any, List, Optional

def solve(board: List[str], word: str) -> bool:
    R, C = len(board), len(board[0])
    used = [[False] * C for _ in range(R)]

    def match(r: int, c: int, k: int) -> bool:
        if k == len(word):
            return True
        if r < 0 or r >= R or c < 0 or c >= C:
            return False
        if used[r][c] or board[r][c] != word[k]:
            return False
        used[r][c] = True
        found = (match(r + 1, c, k + 1) or match(r - 1, c, k + 1)
                 or match(r, c + 1, k + 1) or match(r, c - 1, k + 1))
        used[r][c] = False
        return found

    for r in range(R):
        for c in range(C):
            if match(r, c, 0):
                return True
    return False
