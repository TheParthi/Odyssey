from typing import List


def solve(values: List[int]) -> List[int]:
    n = len(values)
    if n == 0:
        return []
    nxt = [i + 1 if i + 1 < n else None for i in range(n)]
    slow = fast = 0
    while nxt[fast] is not None and nxt[nxt[fast]] is not None:
        slow = nxt[slow]
        fast = nxt[nxt[fast]]
    prev = None
    cur = nxt[slow]
    nxt[slow] = None
    while cur is not None:
        after = nxt[cur]
        nxt[cur] = prev
        prev = cur
        cur = after
    a, b = 0, prev
    while b is not None:
        a_next, b_next = nxt[a], nxt[b]
        nxt[a] = b
        nxt[b] = a_next
        a, b = a_next, b_next
    out = []
    q = 0
    while q is not None:
        out.append(values[q])
        q = nxt[q]
    return out
