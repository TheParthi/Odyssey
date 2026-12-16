from typing import List


class LNode:
    def __init__(self, val, nxt=None):
        self.val = val
        self.next = nxt


def solve(values: List[int]) -> List[int]:
    head = None
    for v in reversed(values):
        head = LNode(v, head)
    count = [0, 0, 0]
    cur = head
    while cur:
        count[cur.val] += 1
        cur = cur.next
    v = 0
    cur = head
    while cur:
        while count[v] == 0:
            v += 1
        cur.val = v
        count[v] -= 1
        cur = cur.next
    out = []
    cur = head
    while cur:
        out.append(cur.val)
        cur = cur.next
    return out
