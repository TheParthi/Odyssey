from typing import Any, List, Optional


class Node:
    def __init__(self, val: int, prev: "Optional[Node]" = None, next: "Optional[Node]" = None):
        self.val = val
        self.prev = prev
        self.next = next


def solve(values: List[int], k: int) -> List[int]:
    head: Optional[Node] = None
    for v in reversed(values):
        node = Node(v, None, head)
        if head is not None:
            head.prev = node
        head = node
    cur = head
    for _ in range(1, k):
        cur = cur.next
    if cur.prev is not None:
        cur.prev.next = cur.next
    else:
        head = cur.next
    if cur.next is not None:
        cur.next.prev = cur.prev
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
