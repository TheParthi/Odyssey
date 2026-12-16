from typing import Any, List, Optional


def solve(M: List[List[int]]) -> int:
    n = len(M)
    top, down = 0, n - 1
    while top < down:
        if M[top][down] == 1:
            top += 1
        else:
            down -= 1
    c = top
    for p in range(n):
        if p != c and (M[c][p] == 1 or M[p][c] == 0):
            return -1
    return c
