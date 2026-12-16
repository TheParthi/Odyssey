from typing import Any, List, Optional


class Node:
    def __init__(self, val: int, next: "Optional[Node]" = None):
        self.val = val
        self.next = next


def solve(values: List[int], x: int, val: int) -> List[int]:
    head: Optional[Node] = None
    for v in reversed(values):
        head = Node(v, head)
    if head.val == x:
        head = Node(val, head)
    else:
        prev = head
        while prev.next is not None and prev.next.val != x:
            prev = prev.next
        if prev.next is not None:
            prev.next = Node(val, prev.next)
    out: List[int] = []
    cur = head
    while cur is not None:
        out.append(cur.val)
        cur = cur.next
    return out
