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


def solve(values: List[int], k: int) -> List[int]:
    dummy = SNode(0, build(values))
    group_prev = dummy
    while True:
        kth = group_prev
        i = 0
        while i < k and kth is not None:
            kth = kth.next
            i += 1
        if kth is None:
            break
        group_next = kth.next
        prev, cur = group_next, group_prev.next
        while cur is not group_next:
            cur.next, prev, cur = prev, cur, cur.next
        first = group_prev.next
        group_prev.next = kth
        group_prev = first
    return to_list(dummy.next)
