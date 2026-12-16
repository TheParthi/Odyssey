from typing import List


def solve(conversions: List[List[int]], queries: List[List[int]]) -> List[int]:
    M = 1000000007
    n = len(conversions) + 1
    adj = [[] for _ in range(n)]
    for s, t, f in conversions:
        adj[s].append((t, f, 1))
        adj[t].append((s, 1, f))
    num = [0] * n
    den = [0] * n
    num[0] = den[0] = 1
    queue = [0]
    h = 0
    while h < len(queue):
        u = queue[h]
        h += 1
        for v, up, down in adj[u]:
            if num[v] == 0:
                num[v] = num[u] * up % M
                den[v] = den[u] * down % M
                queue.append(v)
    ans = []
    for a, b in queries:
        ans.append(num[b] * den[a] % M * pow(den[b] * num[a] % M, M - 2, M) % M)
    return ans
