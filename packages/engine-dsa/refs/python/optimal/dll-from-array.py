from typing import Any, List, Optional


class Node:
    def __init__(self, val: int, prev: "Optional[Node]" = None, next: "Optional[Node]" = None):
        self.val = val
        self.prev = prev
        self.next = next


def solve(values: List[int]) -> List[int]:
    head: Optional[Node] = None
    tail: Optional[Node] = None
    for v in values:
        node = Node(v, tail, None)
        if tail is None:
            head = node
        else:
            tail.next = node
        tail = node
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
