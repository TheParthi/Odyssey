from typing import List, Optional


class BruteNode:
    def __init__(self, val: int, nxt: Optional['BruteNode']) -> None:
        self.val = val
        self.next = nxt


def solve(values: List[int], pos: int) -> List[int]:
    head: Optional[BruteNode] = None
    for v in reversed(values):
        head = BruteNode(v, head)
    node = head
    for _ in range(pos):
        node = node.next
    cur = node
    while cur.next.next is not None:
        cur.val = cur.next.val
        cur = cur.next
    cur.val = cur.next.val
    cur.next = None
    out: List[int] = []
    p = head
    while p is not None:
        out.append(p.val)
        p = p.next
    return out
