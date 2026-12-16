from typing import Any, List, Optional


class Node:
    def __init__(self, val: int, prev: "Optional[Node]" = None, next: "Optional[Node]" = None):
        self.val = val
        self.prev = prev
        self.next = next


def solve(values: List[int]) -> List[int]:
    head: Optional[Node] = None
    for v in reversed(values):
        node = Node(v, None, head)
        if head is not None:
            head.prev = node
        head = node
    if head.next is None:
        head = None
    else:
        tail = head
        while tail.next is not None:
            tail = tail.next
        tail.prev.next = None
        tail.prev = None
    # Walk forward to the last node, then read the list backwards through prev links.
    last = None
    cur = head
    while cur is not None:
        last = cur
        cur = cur.next
    out: List[int] = []
    cur = last
    while cur is not None:
        out.append(cur.val)
        cur = cur.prev
    out.reverse()
    return out
