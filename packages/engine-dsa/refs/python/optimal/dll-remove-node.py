from typing import Any, List, Optional


class Node:
    def __init__(self, val: int, prev: "Optional[Node]" = None, next: "Optional[Node]" = None):
        self.val = val
        self.prev = prev
        self.next = next


def solve(values: List[int], pos: int) -> List[int]:
    head: Optional[Node] = None
    for v in reversed(values):
        node = Node(v, None, head)
        if head is not None:
            head.prev = node
        head = node
    node = head
    for _ in range(1, pos):
        node = node.next
    node.prev.next = node.next
    if node.next is not None:
        node.next.prev = node.prev
    node.prev = None
    node.next = None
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
