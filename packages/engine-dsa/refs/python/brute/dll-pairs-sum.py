from typing import List


class DNode:
    def __init__(self, val, nxt=None):
        self.val = val
        self.prev = None
        self.next = nxt


def solve(values: List[int], target: int) -> List[List[int]]:
    head = None
    for v in reversed(values):
        node = DNode(v, head)
        if head is not None:
            head.prev = node
        head = node
    pairs = []
    a = head
    while a:
        b = a.next
        while b:
            if a.val + b.val == target:
                pairs.append([a.val, b.val])
            b = b.next
        a = a.next
    return pairs
