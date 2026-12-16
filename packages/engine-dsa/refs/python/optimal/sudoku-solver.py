from typing import Any, List, Optional

def solve(board: List[str]) -> List[str]:
    b = [list(row) for row in board]

    def fits(r: int, c: int, d: str) -> bool:
        for k in range(4):
            if b[r][k] == d or b[k][c] == d:
                return False
            if b[2 * (r // 2) + k // 2][2 * (c // 2) + k % 2] == d:
                return False
        return True

    def fill(pos: int) -> bool:
        if pos == 16:
            return True
        r, c = pos // 4, pos % 4
        if b[r][c] != '.':
            return fill(pos + 1)
        for d in '1234':
            if not fits(r, c, d):
                continue
            b[r][c] = d
            if fill(pos + 1):
                return True
            b[r][c] = '.'
        return False

    return [''.join(row) for row in b] if fill(0) else []
