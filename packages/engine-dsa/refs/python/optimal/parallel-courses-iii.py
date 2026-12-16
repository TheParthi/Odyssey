from typing import Any, List, Optional

def solve(n: int, relations: List[List[int]], time: List[int]) -> int:
    nxt = [[] for _ in range(n + 1)]
    indeg = [0] * (n + 1)
    for a, b in relations:
        nxt[a].append(b)
        indeg[b] += 1
    start = [0] * (n + 1)
    queue = [c for c in range(1, n + 1) if indeg[c] == 0]
    head = 0
    answer = 0
    while head < len(queue):
        u = queue[head]
        head += 1
        end = start[u] + time[u - 1]
        answer = max(answer, end)
        for v in nxt[u]:
            start[v] = max(start[v], end)
            indeg[v] -= 1
            if indeg[v] == 0:
                queue.append(v)
    return answer
