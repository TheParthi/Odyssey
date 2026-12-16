import sys
from typing import List


def solve(s: str) -> List[int]:
    sys.setrecursionlimit(10000)
    n = len(s) + 1
    perm = []
    used = [False] * (n + 1)

    def place(pos: int) -> bool:
        if pos == n:
            return True
        for v in range(1, n + 1):
            if used[v]:
                continue
            if pos > 0 and s[pos - 1] == 'I' and perm[pos - 1] > v:
                continue
            if pos > 0 and s[pos - 1] == 'D' and perm[pos - 1] < v:
                continue
            used[v] = True
            perm.append(v)
            if place(pos + 1):
                return True
            perm.pop()
            used[v] = False
        return False

    place(0)
    return perm
