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
    # Walk to the tail along next, then read the values back along prev,
    # so a broken prev link shows up as a wrong answer.
    tail = head
    while tail is not None and tail.next is not None:
        tail = tail.next
    out = []
    while tail is not None:
        out.append(tail.val)
        tail = tail.prev
    out.reverse()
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
