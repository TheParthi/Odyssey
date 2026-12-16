from typing import List


def solve(values: List[int]) -> List[int]:
    n = len(values)
    nxt = [-1] * n
    head = [-1, -1, -1]
    tail = [-1, -1, -1]
    for i in range(n):
        g = (i + 1) % 3
        if head[g] < 0:
            head[g] = i
        else:
            nxt[tail[g]] = i
        tail[g] = i
    out = []
    for g in range(3):
        p = head[g]
        while p >= 0:
            out.append(values[p])
            p = nxt[p]
    return out
