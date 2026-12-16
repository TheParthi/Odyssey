from typing import List


class _Node:
    __slots__ = ('val', 'next')

    def __init__(self, val, nxt):
        self.val = val
        self.next = nxt


def solve(values: List[int], insertVal: int) -> List[int]:
    head = tail = None
    for v in reversed(values):
        head = _Node(v, head)
        if tail is None:
            tail = head
    if tail is not None:
        tail.next = head
    node = _Node(insertVal, None)
    if head is None:
        node.next = node
        head = node
    else:
        prev, cur = head, head.next
        while cur is not head:
            if prev.val <= insertVal <= cur.val:
                break
            if prev.val > cur.val and (insertVal >= prev.val or insertVal <= cur.val):
                break
            prev, cur = cur, cur.next
        node.next = cur
        prev.next = node
    out = [head.val]
    p = head.next
    while p is not head:
        out.append(p.val)
        p = p.next
    return out
