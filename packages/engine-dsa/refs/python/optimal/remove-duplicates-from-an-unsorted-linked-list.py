from typing import List


class _Node:
    __slots__ = ('val', 'next')

    def __init__(self, val, nxt):
        self.val = val
        self.next = nxt


def solve(values: List[int]) -> List[int]:
    head = None
    for v in reversed(values):
        head = _Node(v, head)
    count = {}
    cur = head
    while cur is not None:
        count[cur.val] = count.get(cur.val, 0) + 1
        cur = cur.next
    dummy = _Node(0, head)
    prev = dummy
    while prev.next is not None:
        if count[prev.next.val] > 1:
            prev.next = prev.next.next
        else:
            prev = prev.next
    out = []
    p = dummy.next
    while p is not None:
        out.append(p.val)
        p = p.next
    return out
