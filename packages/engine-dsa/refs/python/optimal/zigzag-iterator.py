from collections import deque
from typing import List


def solve(v1: List[int], v2: List[int]) -> List[int]:
    lists = [v1, v2]
    q = deque()
    if v1:
        q.append((0, 0))
    if v2:
        q.append((1, 0))
    out = []
    while q:
        w, pos = q.popleft()
        if pos + 1 < len(lists[w]):
            q.append((w, pos + 1))
        out.append(lists[w][pos])
    return out
