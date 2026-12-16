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


def reverse(cur):
    prev = None
    while cur:
        cur.next, prev, cur = prev, cur, cur.next
    return prev


def solve(values: List[int]) -> bool:
    head = build(values)
    slow = fast = head
    while fast.next and fast.next.next:
        slow = slow.next
        fast = fast.next.next
    second = reverse(slow.next)
    ok = True
    a, b = head, second
    while b:
        if a.val != b.val:
            ok = False
            break
        a, b = a.next, b.next
    slow.next = reverse(second)
    return ok
