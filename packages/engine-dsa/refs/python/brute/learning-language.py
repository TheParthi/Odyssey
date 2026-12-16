from typing import Any, List, Optional

def solve(n: int, m: int, languages: List[List[int]]) -> int:
    visited = [False] * n
    groups = 0
    silent = 0
    for start in range(n):
        if len(languages[start]) == 0:
            silent += 1
        elif not visited[start]:
            groups += 1
            visited[start] = True
            stack = [start]
            while stack:
                a = stack.pop()
                for b in range(n):
                    if not visited[b] and any(x in languages[b] for x in languages[a]):
                        visited[b] = True
                        stack.append(b)
    if groups == 0:
        return n
    return silent + groups - 1
