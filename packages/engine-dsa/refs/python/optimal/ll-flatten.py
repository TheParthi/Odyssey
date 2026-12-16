from typing import Any, List, Optional


class FNode:
    def __init__(self, val, child=None):
        self.val = val
        self.next = None
        self.child = child


def solve(lists: List[List[int]]) -> List[int]:
    head = None
    for row in reversed(lists):
        top = None
        for v in reversed(row):
            top = FNode(v, top)
        top.next = head
        head = top
    result = None
    col = head
    while col:
        next_col = col.next
        col.next = None
        dummy = tail = FNode(0)
        a, b = result, col
        while a and b:
            if a.val <= b.val:
                tail.child, a = a, a.child
            else:
                tail.child, b = b, b.child
            tail = tail.child
        tail.child = a if a else b
        result = dummy.child
        col = next_col
    out = []
    while result:
        out.append(result.val)
        result = result.child
    return out
