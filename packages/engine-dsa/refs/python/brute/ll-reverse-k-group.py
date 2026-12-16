from typing import List


class LNode:
    def __init__(self, val, nxt=None):
        self.val = val
        self.next = nxt


def build(a):
    head = None
    for v in reversed(a):
        head = LNode(v, head)
    return head


def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out


def solve(values: List[int], k: int) -> List[int]:
    arr = to_list(build(values))
    s = 0
    while s + k <= len(arr):
        arr[s:s + k] = arr[s:s + k][::-1]
        s += k
    return to_list(build(arr))
