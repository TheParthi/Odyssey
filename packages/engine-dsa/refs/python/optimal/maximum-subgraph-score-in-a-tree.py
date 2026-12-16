import sys
from typing import List


def solve(n: int, edges: List[List[int]], good: List[int]) -> List[int]:
    sys.setrecursionlimit(10000 + 4 * n)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    down = [0] * n
    ans = [0] * n

    def below(x, frm):
        down[x] = 1 if good[x] == 1 else -1
        for y in adj[x]:
            if y != frm:
                below(y, x)
                down[x] += max(0, down[y])

    def reroot(x, frm, up):
        ans[x] = down[x] + max(0, up)
        for y in adj[x]:
            if y != frm:
                reroot(y, x, ans[x] - max(0, down[y]))

    below(0, -1)
    reroot(0, -1, 0)
    return ans
