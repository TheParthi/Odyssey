from typing import Any, List, Optional

def solve(M: List[List[int]]) -> int:
    n = len(M)
    known_by = [0] * n
    knows = [0] * n
    for i in range(n):
        for j in range(n):
            if M[i][j] == 1:
                knows[i] += 1
                known_by[j] += 1
    for p in range(n):
        if known_by[p] == n - 1 and knows[p] == 0:
            return p
    return -1
