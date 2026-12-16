from typing import Any, List, Optional


def solve(mat: List[List[int]]) -> int:
    for x in mat[0]:
        in_all = True
        for r in range(1, len(mat)):
            if x not in mat[r]:
                in_all = False
                break
        if in_all:
            return x
    return -1
