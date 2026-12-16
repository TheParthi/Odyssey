from typing import List


def fits(board, pattern, i, j):
    to_digit = {}
    to_sym = {}
    for x in range(len(pattern)):
        for y in range(len(pattern[0])):
            p = pattern[x][y]
            d = board[i + x][j + y]
            if p <= '9' and int(p) != d:
                return False
            if to_digit.get(p, d) != d:
                return False
            if to_sym.get(d, p) != p:
                return False
            to_digit[p] = d
            to_sym[d] = p
    return True


def solve(board: List[List[int]], pattern: List[str]) -> List[int]:
    r, c = len(pattern), len(pattern[0])
    for i in range(len(board) - r + 1):
        for j in range(len(board[0]) - c + 1):
            if fits(board, pattern, i, j):
                return [i, j]
    return [-1, -1]
