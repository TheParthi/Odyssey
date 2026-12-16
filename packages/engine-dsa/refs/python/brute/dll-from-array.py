from typing import List, Optional


class _Node:
    __slots__ = ('val', 'prev', 'next')

    def __init__(self, val: int) -> None:
        self.val = val
        self.prev: Optional['_Node'] = None
        self.next: Optional['_Node'] = None


def solve(values: List[int]) -> List[int]:
    head = None
    for v in values:
        node = _Node(v)
        if head is None:
            head = node
        else:
            cur = head
            while cur.next is not None:
                cur = cur.next
            cur.next = node
            node.prev = cur
    last = None
    cur = head
    while cur is not None:
        last = cur
        cur = cur.next
    out = []
    cur = last
    while cur is not None:
        out.append(cur.val)
        cur = cur.prev
    out.reverse()
    return out
