from typing import List, Optional


class BruteNode:
    def __init__(self, val: int, nxt: Optional['BruteNode']) -> None:
        self.val = val
        self.next = nxt


def solve(values: List[int]) -> List[int]:
    head: Optional[BruteNode] = None
    for v in reversed(values):
        head = BruteNode(v, head)
    digits: List[int] = []
    cur = head
    while cur is not None:
        digits.append(cur.val)
        cur = cur.next
    k = len(digits) - 1
    while k >= 0 and digits[k] == 9:
        digits[k] = 0
        k -= 1
    if k < 0:
        digits.insert(0, 1)
    else:
        digits[k] += 1
    out: Optional[BruteNode] = None
    for v in reversed(digits):
        out = BruteNode(v, out)
    res: List[int] = []
    p = out
    while p is not None:
        res.append(p.val)
        p = p.next
    return res
