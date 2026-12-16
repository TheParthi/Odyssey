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


def solve(values: List[int]) -> List[int]:
    head = build(values)
    last_not_nine = None
    cur = head
    while cur:
        if cur.val != 9:
            last_not_nine = cur
        cur = cur.next
    if last_not_nine is None:
        head = SNode(1, head)
        last_not_nine = head
    else:
        last_not_nine.val += 1
    cur = last_not_nine.next
    while cur:
        cur.val = 0
        cur = cur.next
    return to_list(head)
