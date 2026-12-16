from typing import Any, List, Optional
from collections import deque
def solve(tasks: List[str], resources: List[List[str]], available: List[str]) -> List[str]:
    supply = set(available)
    waiting = {}
    users = {}
    queue = deque()
    for i in range(len(tasks)):
        need = 0
        for r in resources[i]:
            if r in supply:
                continue
            need += 1
            users.setdefault(r, []).append(tasks[i])
        waiting[tasks[i]] = need
        if need == 0:
            queue.append(tasks[i])
    done = []
    while queue:
        t = queue.popleft()
        done.append(t)
        for u in users.get(t, []):
            waiting[u] -= 1
            if waiting[u] == 0:
                queue.append(u)
    return done
