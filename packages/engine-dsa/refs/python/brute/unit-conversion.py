from typing import List


def solve(conversions: List[List[int]], queries: List[List[int]]) -> List[int]:
    M = 1000000007
    n = len(conversions) + 1
    adj = [[] for _ in range(n)]
    for s, t, f in conversions:
        adj[s].append((t, f, 1))
        adj[t].append((s, 1, f))

    def power(x, e):
        acc = 1
        x %= M
        while e > 0:
            if e & 1:
                acc = acc * x % M
            x = x * x % M
            e >>= 1
        return acc

    answer = []
    for a, b in queries:
        num = [0] * n
        den = [0] * n
        num[a] = den[a] = 1
        queue = [a]
        h = 0
        while h < len(queue):
            u = queue[h]
            h += 1
            for v, up, down in adj[u]:
                if num[v] == 0:
                    num[v] = num[u] * up % M
                    den[v] = den[u] * down % M
                    queue.append(v)
        answer.append(num[b] * power(den[b], M - 2) % M)
    return answer
