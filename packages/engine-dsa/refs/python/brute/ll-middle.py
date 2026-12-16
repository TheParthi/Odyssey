from typing import List


class LNode:
    def __init__(self, val, nxt=None):
        self.val = val
        self.next = nxt


def solve(values: List[int]) -> List[int]:
    head = None
    for v in reversed(values):
        head = LNode(v, head)
    n = 0
    cur = head
    while cur:
        n += 1
        cur = cur.next
    mid = head
    for _ in range(n // 2):
        mid = mid.next
    out = []
    while mid:
        out.append(mid.val)
        mid = mid.next
    return out
