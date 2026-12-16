from typing import List


def solve(colors: List[int], queries: List[List[int]]) -> List[int]:
    n = len(colors)
    near = [[-1] * n for _ in range(4)]
    last = [-1] * 4
    nxt = [-1] * 4
    for i in range(n):
        last[colors[i]] = i
        for c in range(1, 4):
            near[c][i] = -1 if last[c] == -1 else i - last[c]
    for i in range(n - 1, -1, -1):
        nxt[colors[i]] = i
        for c in range(1, 4):
            if nxt[c] != -1 and (near[c][i] == -1 or nxt[c] - i < near[c][i]):
                near[c][i] = nxt[c] - i
    return [near[c][i] for i, c in queries]
