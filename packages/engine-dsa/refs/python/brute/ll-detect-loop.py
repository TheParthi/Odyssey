from typing import List


class LNode:
    def __init__(self, val):
        self.val = val
        self.next = None


def solve(values: List[int], pos: int) -> bool:
    nodes = [LNode(v) for v in values]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    if pos >= 0:
        nodes[-1].next = nodes[pos]
    cur = nodes[0] if nodes else None
    seen = set()
    while cur:
        if id(cur) in seen:
            return True
        seen.add(id(cur))
        cur = cur.next
    return False
