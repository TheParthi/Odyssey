from typing import List


class RNode:
    def __init__(self, val):
        self.val = val
        self.next = None
        self.random = None


def solve(values: List[int], randoms: List[int]) -> Result:
    n = len(values)
    nodes = [RNode(v) for v in values]
    for i in range(n):
        nodes[i].next = nodes[i + 1] if i + 1 < n else None
        nodes[i].random = None if randoms[i] == -1 else nodes[randoms[i]]
    head = nodes[0]
    copy_of = {}
    cur = head
    while cur:
        copy_of[id(cur)] = RNode(cur.val)
        cur = cur.next
    cur = head
    while cur:
        copy = copy_of[id(cur)]
        copy.next = None if cur.next is None else copy_of[id(cur.next)]
        copy.random = None if cur.random is None else copy_of[id(cur.random)]
        cur = cur.next
    copy_head = copy_of[id(head)]
    pos = {}
    k = 0
    c = copy_head
    while c:
        pos[id(c)] = k
        k += 1
        c = c.next
    original = {id(node) for node in nodes}
    clone = []
    fresh = True
    c = copy_head
    while c:
        r = -1 if c.random is None else pos[id(c.random)]
        clone.append(f"{c.val}({r})")
        fresh = fresh and id(c) not in original and not (c.random is not None and id(c.random) in original)
        c = c.next
    intact = all(nodes[i].next is (nodes[i + 1] if i + 1 < n else None) for i in range(n))
    return Result(clone, fresh, intact)
