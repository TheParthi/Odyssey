from typing import List


class LNode:
    def __init__(self, val, nxt=None):
        self.val = val
        self.next = nxt


def solve(values: List[int], n: int) -> List[int]:
    head = None
    for v in reversed(values):
        head = LNode(v, head)
    length = 0
    cur = head
    while cur:
        length += 1
        cur = cur.next
    if n == length:
        head = head.next
    else:
        cur = head
        for _ in range(1, length - n):
            cur = cur.next
        cur.next = cur.next.next
    out = []
    cur = head
    while cur:
        out.append(cur.val)
        cur = cur.next
    return out
