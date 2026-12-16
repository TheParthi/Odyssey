from typing import List, Optional


class _Node:
    __slots__ = ('val', 'next')

    def __init__(self, val: int, nxt: Optional['_Node']) -> None:
        self.val = val
        self.next = nxt


def solve(values: List[int]) -> List[int]:
    head = None
    for v in reversed(values):
        head = _Node(v, head)
    n = 0
    cur = head
    while cur is not None:
        n += 1
        cur = cur.next
    out = []
    for k in range(n):
        cur = head
        for _ in range(k):
            cur = cur.next
        out.append(cur.val)
    return out
