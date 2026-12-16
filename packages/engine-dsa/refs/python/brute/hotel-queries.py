from typing import List


def solve(rooms: List[int], groups: List[int]) -> List[int]:
    free = rooms[:]
    out = []
    for g in groups:
        k = 0
        while k < len(free) and free[k] < g:
            k += 1
        if k == len(free):
            out.append(0)
        else:
            free[k] -= g
            out.append(k + 1)
    return out
