from typing import Any, List, Optional


class Node:
    def __init__(self, val: int, next: "Optional[Node]" = None):
        self.val = val
        self.next = next


def solve(values: List[int]) -> int:
    head: Optional[Node] = None
    for v in reversed(values):
        head = Node(v, head)
    count = 0
    cur = head
    while cur is not None:
        count += 1
        cur = cur.next
    return count
