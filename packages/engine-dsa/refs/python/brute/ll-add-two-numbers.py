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


def to_number(head):
    x, place = 0, 1
    while head:
        x += head.val * place
        place *= 10
        head = head.next
    return x


def solve(a: List[int], b: List[int]) -> List[int]:
    total = to_number(build(a)) + to_number(build(b))
    dummy = LNode(0)
    tail = dummy
    while True:
        tail.next = LNode(total % 10)
        tail = tail.next
        total //= 10
        if total == 0:
            break
    out = []
    cur = dummy.next
    while cur:
        out.append(cur.val)
        cur = cur.next
    return out
