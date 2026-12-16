from typing import List


class _Node:
    __slots__ = ('val', 'next')

    def __init__(self, val, nxt):
        self.val = val
        self.next = nxt


def solve(values: List[int], pos: int) -> List[int]:
    head = None
    for v in reversed(values):
        head = _Node(v, head)
    node = head
    for _ in range(pos):
        node = node.next
    after = node.next
    node.val = after.val
    node.next = after.next
    out = []
    p = head
    while p is not None:
        out.append(p.val)
        p = p.next
    return out
