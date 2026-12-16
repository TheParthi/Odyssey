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


def solve(values: List[int], target: int) -> List[List[int]]:
    head = build(values)
    pairs = []
    if head is None:
        return pairs
    right = head
    while right.next:
        right = right.next
    left = head
    while left.val < right.val:
        s = left.val + right.val
        if s == target:
            pairs.append([left.val, right.val])
            left, right = left.next, right.prev
        elif s < target:
            left = left.next
        else:
            right = right.prev
    return pairs
