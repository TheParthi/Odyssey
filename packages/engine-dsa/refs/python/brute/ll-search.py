from typing import List, Optional


class _Node:
    __slots__ = ('val', 'next')

    def __init__(self, val: int, nxt: Optional['_Node']) -> None:
        self.val = val
        self.next = nxt


def solve(values: List[int], key: int) -> bool:
    head = None
    for v in reversed(values):
        head = _Node(v, head)
    arr = []
    cur = head
    while cur is not None:
        arr.append(cur.val)
        cur = cur.next
    return key in arr
