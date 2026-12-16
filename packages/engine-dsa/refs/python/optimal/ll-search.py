from typing import Any, List, Optional


class Node:
    def __init__(self, val: int, next: "Optional[Node]" = None):
        self.val = val
        self.next = next


def solve(values: List[int], key: int) -> bool:
    head: Optional[Node] = None
    for v in reversed(values):
        head = Node(v, head)
    cur = head
    while cur is not None:
        if cur.val == key:
            return True
        cur = cur.next
    return False
