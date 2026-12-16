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


def solve(values: List[int]) -> List[int]:
    arr = to_list(build(values))
    odd = [arr[i] for i in range(0, len(arr), 2)]
    even = [arr[i] for i in range(1, len(arr), 2)]
    arr[:] = odd + even
    return to_list(build(arr))
