from typing import Any, List, Optional


class DNode:
    def __init__(self, val, prev=None, next=None):
        self.val = val
        self.prev = prev
        self.next = next


def solve(values: List[int], pos: int, x: int) -> List[int]:
    head = None
    for v in reversed(values):
        node = DNode(v, None, head)
        if head is not None:
            head.prev = node
        head = node
    node = head
    for _ in range(pos - 1):
        node = node.next
    fresh = DNode(x, node.prev, node)
    node.prev.next = fresh
    node.prev = fresh
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out
