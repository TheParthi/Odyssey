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
    dummy = _Node(0, head)
    not_nine = dummy
    cur = head
    while cur is not None:
        if cur.val != 9:
            not_nine = cur
        cur = cur.next
    not_nine.val += 1
    cur = not_nine.next
    while cur is not None:
        cur.val = 0
        cur = cur.next
    p = dummy if dummy.val == 1 else head
    out = []
    while p is not None:
        out.append(p.val)
        p = p.next
    return out
