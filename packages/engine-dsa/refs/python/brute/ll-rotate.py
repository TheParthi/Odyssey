from typing import List


class LNode:
    def __init__(self, val, nxt=None):
        self.val = val
        self.next = nxt


def solve(values: List[int], k: int) -> List[int]:
    head = None
    for v in reversed(values):
        head = LNode(v, head)
    if head is not None and head.next is not None:
        n = 0
        cur = head
        while cur:
            n += 1
            cur = cur.next
        for _ in range(k % n):
            before = head
            while before.next.next is not None:
                before = before.next
            last = before.next
            before.next = None
            last.next = head
            head = last
    out = []
    cur = head
    while cur:
        out.append(cur.val)
        cur = cur.next
    return out
