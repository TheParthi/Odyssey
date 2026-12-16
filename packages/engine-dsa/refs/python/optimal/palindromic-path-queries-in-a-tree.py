from typing import Any, List, Optional


def solve(n: int, edges: List[Edge], s: str, queries: List[Query]) -> List[bool]:
    adj = [[] for _ in range(n)]
    for e in edges:
        adj[e.u].append(e.v)
        adj[e.v].append(e.u)
    LOG = 1
    while (1 << LOG) < n:
        LOG += 1
    up = [[0] * n for _ in range(LOG)]
    depth = [0] * n
    tin = [0] * n
    tout = [0] * n
    fen = [0] * (n + 1)
    letters = list(s)
    timer = 0
    it = [0] * n
    st = [0]
    tin[0] = timer
    timer += 1
    while st:
        x = st[-1]
        if it[x] < len(adj[x]):
            y = adj[x][it[x]]
            it[x] += 1
            if y == up[0][x]:
                continue
            depth[y] = depth[x] + 1
            up[0][y] = x
            tin[y] = timer
            timer += 1
            st.append(y)
        else:
            tout[x] = timer
            st.pop()
    for j in range(1, LOG):
        prev, cur = up[j - 1], up[j]
        for x in range(n):
            cur[x] = prev[prev[x]]

    def add(i, d):
        k = i + 1
        while k <= n:
            fen[k] ^= d
            k += k & -k

    def mask_of(x):
        m = 0
        k = tin[x] + 1
        while k > 0:
            m ^= fen[k]
            k -= k & -k
        return m

    def lca(a, b):
        if depth[a] < depth[b]:
            a, b = b, a
        for j in range(LOG - 1, -1, -1):
            if depth[a] - (1 << j) >= depth[b]:
                a = up[j][a]
        if a == b:
            return a
        for j in range(LOG - 1, -1, -1):
            if up[j][a] != up[j][b]:
                a = up[j][a]
                b = up[j][b]
        return up[0][a]

    def bit(ch):
        return 1 << (ord(ch) - 97)

    for x in range(n):
        add(tin[x], bit(letters[x]))
        add(tout[x], bit(letters[x]))
    ans = []
    for q in queries:
        if q.kind == 'update':
            change = bit(letters[q.u]) ^ bit(q.c)
            letters[q.u] = q.c
            add(tin[q.u], change)
            add(tout[q.u], change)
            continue
        top = lca(q.u, q.v)
        mask = mask_of(q.u) ^ mask_of(q.v) ^ bit(letters[top])
        ans.append((mask & (mask - 1)) == 0)
    return ans
