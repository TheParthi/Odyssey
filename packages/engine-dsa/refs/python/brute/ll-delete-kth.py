from typing import List, Optional


class _Node:
    __slots__ = ('val', 'next')

    def __init__(self, val: int, nxt: Optional['_Node']) -> None:
        self.val = val
        self.next = nxt


def _build(values: List[int]) -> Optional[_Node]:
    head = None
    for v in reversed(values):
        head = _Node(v, head)
    return head


def _clamp(i: int, n: int) -> int:
    return max(n + i, 0) if i < 0 else min(i, n)


def solve(values: List[int], k: int) -> List[int]:
    arr = []
    cur = _build(values)
    while cur is not None:
        arr.append(cur.val)
        cur = cur.next
    at = _clamp(k - 1, len(arr))
    if at < len(arr):
        del arr[at]
    out = []
    cur = _build(arr)
    while cur is not None:
        out.append(cur.val)
        cur = cur.next
    return out
