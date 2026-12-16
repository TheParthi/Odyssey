from typing import List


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
    arr = []
    col = head
    while col:
        cur = col
        while cur:
            arr.append(cur.val)
            cur = cur.child
        col = col.next
    arr.sort()
    result = None
    for v in reversed(arr):
        result = FNode(v, result)
    out = []
    while result:
        out.append(result.val)
        result = result.child
    return out
