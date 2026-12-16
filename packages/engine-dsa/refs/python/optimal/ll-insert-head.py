from typing import Any, List, Optional


class Node:
    def __init__(self, val: int, next: "Optional[Node]" = None):
        self.val = val
        self.next = next


def solve(values: List[int], x: int) -> List[int]:
    head: Optional[Node] = None
    for v in reversed(values):
        head = Node(v, head)
    head = Node(x, head)
    out: List[int] = []
    cur = head
    while cur is not None:
        out.append(cur.val)
        cur = cur.next
    return out
