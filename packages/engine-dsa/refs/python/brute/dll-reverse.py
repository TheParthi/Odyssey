from typing import List


class DNode:
    def __init__(self, val, nxt=None):
        self.val = val
        self.prev = None
        self.next = nxt


def solve(values: List[int]) -> List[int]:
    head = None
    for v in reversed(values):
        node = DNode(v, head)
        if head is not None:
            head.prev = node
        head = node
    stack = []
    cur = head
    while cur:
        stack.append(cur.val)
        cur = cur.next
    cur = head
    while cur:
        cur.val = stack.pop()
        cur = cur.next
    last, cur = None, head
    while cur:
        last, cur = cur, cur.next
    out = []
    cur = last
    while cur:
        out.append(cur.val)
        cur = cur.prev
    out.reverse()
    return out
