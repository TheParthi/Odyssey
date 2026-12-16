from typing import List


def solve(n: int, p: List[int]) -> int:
    kids = [[] for _ in range(n + 1)]
    level = []
    for i in range(1, n + 1):
        if p[i - 1] == -1:
            level.append(i)
        else:
            kids[p[i - 1]].append(i)
    groups = 0
    while level:
        groups += 1
        nxt = []
        for boss in level:
            nxt.extend(kids[boss])
        level = nxt
    return groups
