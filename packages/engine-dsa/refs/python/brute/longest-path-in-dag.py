from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> int:
    adj = [[] for _ in range(n + 1)]
    for u, v in edges:
        adj[u].append(v)

    def longest_from(node):
        best = 0
        for nxt in adj[node]:
            best = max(best, 1 + longest_from(nxt))
        return best

    answer = 0
    for s in range(1, n + 1):
        answer = max(answer, longest_from(s))
    return answer
