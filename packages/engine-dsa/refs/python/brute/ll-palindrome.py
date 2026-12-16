from typing import List


class LNode:
    def __init__(self, val, nxt=None):
        self.val = val
        self.next = nxt


def solve(values: List[int]) -> bool:
    head = None
    for v in reversed(values):
        head = LNode(v, head)
    arr = []
    while head:
        arr.append(head.val)
        head = head.next
    i, j = 0, len(arr) - 1
    while i < j:
        if arr[i] != arr[j]:
            return False
        i += 1
        j -= 1
    return True
