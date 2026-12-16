from typing import List, Optional


class _Node:
    __slots__ = ('val', 'prev', 'next')

    def __init__(self, val: int, nxt: Optional['_Node']) -> None:
        self.val = val
        self.prev = None
        self.next = nxt


def _build(values: List[int]) -> Optional[_Node]:
    head = None
    for v in reversed(values):
        node = _Node(v, head)
        if head is not None:
            head.prev = node
        head = node
    return head


def _clamp(i: int, n: int) -> int:
    return max(n + i, 0) if i < 0 else min(i, n)


def solve(values: List[int], pos: int) -> List[int]:
    arr = []
    cur = _build(values)
    while cur is not None:
        arr.append(cur.val)
        cur = cur.next
    at = _clamp(pos - 1, len(arr))
    if at < len(arr):
        del arr[at]
    head = _build(arr)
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
