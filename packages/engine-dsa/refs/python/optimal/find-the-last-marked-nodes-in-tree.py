from typing import List


def solve(n: int, edges: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    par = [-2] * n
    par[0] = -1
    order = [0]
    i = 0
    while i < len(order):
        x = order[i]
        for y in adj[x]:
            if par[y] == -2:
                par[y] = x
                order.append(y)
        i += 1
    down1 = [n - 1 - k for k in range(n)]
    down2 = [-1] * n
    from1 = [-1] * n
    for i in range(n - 1, 0, -1):
        x = order[i]
        p = par[x]
        s = down1[x] + n
        if s > down1[p]:
            down2[p] = down1[p]
            down1[p] = s
            from1[p] = x
        elif s > down2[p]:
            down2[p] = s
    up = [-1] * n
    answer = [0] * n
    for i in range(n):
        x = order[i]
        p = par[x]
        if p >= 0:
            side = down2[p] if from1[p] == x else down1[p]
            up[x] = n + max(up[p], side)
        answer[x] = n - 1 - (max(down1[x], up[x]) % n)
    return answer
