from typing import Any, List, Optional


class SNode:
    def __init__(self, val, index):
        self.val = val
        self.index = index
        self.next = None


def solve(values: List[int], pos: int) -> int:
    nodes = [SNode(v, i) for i, v in enumerate(values)]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    if pos >= 0:
        nodes[-1].next = nodes[pos]
    head = nodes[0] if nodes else None
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            entry = head
            while entry is not slow:
                entry = entry.next
                slow = slow.next
            return entry.index
    return -1
