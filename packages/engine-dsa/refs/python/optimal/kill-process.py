from collections import deque
from typing import List


def solve(pid: List[int], ppid: List[int], kill: int) -> List[int]:
    kids = {}
    for p, pp in zip(pid, ppid):
        kids.setdefault(pp, []).append(p)
    dead = []
    q = deque([kill])
    while q:
        x = q.popleft()
        dead.append(x)
        q.extend(kids.get(x, []))
    return dead
