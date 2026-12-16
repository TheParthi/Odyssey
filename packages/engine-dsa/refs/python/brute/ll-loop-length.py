from typing import List


class LNode:
    def __init__(self, val, nxt=None):
        self.val = val
        self.next = nxt


def solve(values: List[int], pos: int) -> int:
    head = None
    for v in reversed(values):
        head = LNode(v, head)
    if pos >= 0:
        at = head
        for _ in range(pos):
            at = at.next
        tail = head
        while tail.next:
            tail = tail.next
        tail.next = at
    seen = {}
    step = 0
    cur = head
    while cur:
        if id(cur) in seen:
            return step - seen[id(cur)]
        seen[id(cur)] = step
        step += 1
        cur = cur.next
    return 0
