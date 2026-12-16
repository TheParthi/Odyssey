from typing import List, Optional


class BruteNode:
    def __init__(self, val: int, nxt: Optional['BruteNode']) -> None:
        self.val = val
        self.next = nxt


def solve(values: List[int], insertVal: int) -> List[int]:
    head: Optional[BruteNode] = None
    tail: Optional[BruteNode] = None
    for v in reversed(values):
        head = BruteNode(v, head)
        if tail is None:
            tail = head
    if tail is not None:
        tail.next = head
    arr: List[int] = []
    if head is not None:
        arr.append(head.val)
        p = head.next
        while p is not head:
            arr.append(p.val)
            p = p.next
    arr.append(insertVal)
    arr.sort()
    first: Optional[BruteNode] = None
    last: Optional[BruteNode] = None
    for v in reversed(arr):
        first = BruteNode(v, first)
        if last is None:
            last = first
    last.next = first
    out = [first.val]
    p = first.next
    while p is not first:
        out.append(p.val)
        p = p.next
    return out
