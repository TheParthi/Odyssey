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
    zero, one, two = SNode(-1), SNode(-1), SNode(-1)
    tails = [zero, one, two]
    cur = head
    while cur:
        tails[cur.val].next = cur
        tails[cur.val] = cur
        cur = cur.next
    tails[2].next = None
    tails[1].next = two.next
    tails[0].next = one.next
    return to_list(zero.next)
