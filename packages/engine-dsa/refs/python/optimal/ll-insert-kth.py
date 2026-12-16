from typing import Any, List, Optional


class Node:
    def __init__(self, val: int, next: "Optional[Node]" = None):
        self.val = val
        self.next = next


def solve(values: List[int], x: int, k: int) -> List[int]:
    head: Optional[Node] = None
    for v in reversed(values):
        head = Node(v, head)
    if k == 1:
        head = Node(x, head)
    else:
        prev = head
        for _ in range(1, k - 1):
            prev = prev.next
        prev.next = Node(x, prev.next)
    out: List[int] = []
    cur = head
    while cur is not None:
        out.append(cur.val)
        cur = cur.next
    return out
