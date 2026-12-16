from typing import List


class LNode:
    def __init__(self, val, nxt=None):
        self.val = val
        self.next = nxt


def prepend(a, tail):
    head = tail
    for v in reversed(a):
        head = LNode(v, head)
    return head


def solve(a: List[int], b: List[int], shared: List[int]) -> int:
    common = prepend(shared, None)
    head_a, head_b = prepend(a, common), prepend(b, common)
    seen = set()
    p = head_a
    while p:
        seen.add(id(p))
        p = p.next
    p = head_b
    while p:
        if id(p) in seen:
            return p.val
        p = p.next
    return -1
