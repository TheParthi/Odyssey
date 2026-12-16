from typing import Any, List, Optional


class DNode:
    def __init__(self, val, prev=None, next=None):
        self.val = val
        self.prev = prev
        self.next = next


def solve(values: List[int]) -> List[int]:
    head = None
    for v in reversed(values):
        node = DNode(v, None, head)
        if head is not None:
            head.prev = node
        head = node
    cur, front = head, None
    while cur is not None:
        cur.prev, cur.next = cur.next, cur.prev
        front = cur
        cur = cur.prev
    head = front
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out
