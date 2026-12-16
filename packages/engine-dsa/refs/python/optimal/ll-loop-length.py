from typing import Any, List, Optional


class SNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def build(values):
    head = None
    for v in reversed(values):
        head = SNode(v, head)
    return head


def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out


def solve(values: List[int], pos: int) -> int:
    head = build(values)
    if pos >= 0:
        at = head
        for _ in range(pos):
            at = at.next
        tail = head
        while tail.next:
            tail = tail.next
        tail.next = at
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            count = 1
            cur = slow.next
            while cur is not slow:
                count += 1
                cur = cur.next
            return count
    return 0
