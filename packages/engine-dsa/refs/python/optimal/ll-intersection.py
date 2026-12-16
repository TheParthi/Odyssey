from typing import Any, List, Optional


class SNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def length(p):
    n = 0
    while p:
        n += 1
        p = p.next
    return n


def solve(a: List[int], b: List[int], shared: List[int]) -> int:
    common = None
    for v in reversed(shared):
        common = SNode(v, common)
    head_a = head_b = common
    for v in reversed(a):
        head_a = SNode(v, head_a)
    for v in reversed(b):
        head_b = SNode(v, head_b)
    len_a, len_b = length(head_a), length(head_b)
    pa, pb = head_a, head_b
    while len_a > len_b:
        pa = pa.next
        len_a -= 1
    while len_b > len_a:
        pb = pb.next
        len_b -= 1
    while pa is not pb:
        pa, pb = pa.next, pb.next
    return -1 if pa is None else pa.val
