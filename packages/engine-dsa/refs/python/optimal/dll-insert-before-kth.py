from typing import Any, List, Optional


class DNode:
    def __init__(self, val, prev=None, next=None):
        self.val = val
        self.prev = prev
        self.next = next


def solve(values: List[int], x: int, k: int) -> List[int]:
    head = None
    for v in reversed(values):
        node = DNode(v, None, head)
        if head is not None:
            head.prev = node
        head = node
    cur = head
    for _ in range(k - 1):
        cur = cur.next
    node = DNode(x, cur.prev, cur)
    if cur.prev is not None:
        cur.prev.next = node
    else:
        head = node
    cur.prev = node
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out
