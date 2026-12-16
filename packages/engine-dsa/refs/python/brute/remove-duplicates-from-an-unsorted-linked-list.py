from typing import List, Optional


class BruteNode:
    def __init__(self, val: int, nxt: Optional['BruteNode']) -> None:
        self.val = val
        self.next = nxt


def solve(values: List[int]) -> List[int]:
    head: Optional[BruteNode] = None
    for v in reversed(values):
        head = BruteNode(v, head)
    dummy = BruteNode(0, None)
    tail = dummy
    cur = head
    while cur is not None:
        count = 0
        scan = head
        while scan is not None:
            if scan.val == cur.val:
                count += 1
            scan = scan.next
        if count == 1:
            tail.next = BruteNode(cur.val, None)
            tail = tail.next
        cur = cur.next
    out: List[int] = []
    p = dummy.next
    while p is not None:
        out.append(p.val)
        p = p.next
    return out
