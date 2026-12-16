from typing import Any, List, Optional


class RNode:
    def __init__(self, val):
        self.val = val
        self.next = None
        self.random = None


def solve(values: List[int], randoms: List[int]) -> Result:
    nodes = [RNode(v) for v in values]
    n = len(nodes)
    for i, node in enumerate(nodes):
        node.next = nodes[i + 1] if i + 1 < n else None
        node.random = None if randoms[i] == -1 else nodes[randoms[i]]
    head = nodes[0]
    cur = head
    while cur:
        copy = RNode(cur.val)
        copy.next = cur.next
        cur.next = copy
        cur = copy.next
    cur = head
    while cur:
        if cur.random:
            cur.next.random = cur.random.next
        cur = cur.next.next
    copy_head = head.next
    cur = head
    while cur:
        copy = cur.next
        cur.next = copy.next
        if copy.next:
            copy.next = copy.next.next
        cur = cur.next
    originals = {id(x) for x in nodes}
    pos = {}
    c, k = copy_head, 0
    while c:
        pos[id(c)] = k
        k += 1
        c = c.next
    clone = []
    fresh = True
    c = copy_head
    while c:
        r = -1 if c.random is None else pos[id(c.random)]
        clone.append(f'{c.val}({r})')
        fresh = fresh and id(c) not in originals and (c.random is None or id(c.random) not in originals)
        c = c.next
    intact = all(nodes[i].next is (nodes[i + 1] if i + 1 < n else None) for i in range(n))
    return Result(clone, fresh, intact)
