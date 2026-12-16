from typing import Any, List, Optional


class DNode:
    def __init__(self, val, prev=None, next=None):
        self.val = val
        self.prev = prev
        self.next = next


def build(values):
    head = None
    for v in reversed(values):
        node = DNode(v, None, head)
        if head is not None:
            head.prev = node
        head = node
    return head


def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out


def solve(values: List[int]) -> List[int]:
    head = build(values)
    cur = head
    while cur and cur.next:
        if cur.next.val == cur.val:
            dup = cur.next
            cur.next = dup.next
            if dup.next:
                dup.next.prev = cur
            dup.prev = dup.next = None
        else:
            cur = cur.next
    return to_list(head)
