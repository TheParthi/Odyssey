from typing import Any, List, Optional

def solve(words: List[str], k: int) -> str:
    adj = [[] for _ in range(k)]
    indeg = [0] * k
    for s, t in zip(words, words[1:]):
        j = 0
        while j < len(s) and j < len(t) and s[j] == t[j]:
            j += 1
        if j == len(s) or j == len(t):
            if len(s) > len(t):
                return ''
            continue
        u, v = ord(s[j]) - 97, ord(t[j]) - 97
        adj[u].append(v)
        indeg[v] += 1
    ready = [c for c in range(k) if indeg[c] == 0]
    order = []
    while ready:
        u = min(ready)
        ready.remove(u)
        order.append(chr(97 + u))
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                ready.append(v)
    return ''.join(order) if len(order) == k else ''
