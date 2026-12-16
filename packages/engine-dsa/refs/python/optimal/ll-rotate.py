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
    head = build(values)
    if head and k > 0:
        n, tail = 1, head
        while tail.next:
            tail = tail.next
            n += 1
        steps = k % n
        if steps:
            new_tail = head
            for _ in range(n - steps - 1):
                new_tail = new_tail.next
            tail.next = head
            head = new_tail.next
            new_tail.next = None
    return to_list(head)
