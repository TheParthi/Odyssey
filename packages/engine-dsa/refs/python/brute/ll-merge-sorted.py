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


def solve(a: List[int], b: List[int]) -> List[int]:
    arr = to_list(build(a)) + to_list(build(b))
    arr.sort()
    return to_list(build(arr))
