from typing import List


class DNode:
    def __init__(self, val, nxt=None):
        self.val = val
        self.prev = None
        self.next = nxt


def build(vals):
    head = None
    for v in reversed(vals):
        node = DNode(v, head)
        if head is not None:
            head.prev = node
        head = node
    return head


def solve(values: List[int], key: int) -> List[int]:
    head = build(values)
    arr = []
    cur = head
    while cur:
        arr.append(cur.val)
        cur = cur.next
    for i in range(len(arr) - 1, -1, -1):
        if arr[i] == key:
            arr.pop(i)
    head = build(arr)
    last, cur = None, head
    while cur:
        last, cur = cur, cur.next
    out = []
    cur = last
    while cur:
        out.append(cur.val)
        cur = cur.prev
    out.reverse()
    return out
