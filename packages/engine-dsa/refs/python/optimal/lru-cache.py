from typing import Any, List, Optional


class LNode:
    __slots__ = ('key', 'value', 'prev', 'next')

    def __init__(self, key, value):
        self.key = key
        self.value = value
        self.prev = None
        self.next = None


def solve(cap: int, ops: List[Op]) -> List[Optional[int]]:
    head, tail = LNode(-1, 0), LNode(-1, 0)
    head.next, tail.prev = tail, head

    def unlink(node):
        node.prev.next = node.next
        node.next.prev = node.prev

    def add_front(node):
        node.next = head.next
        node.prev = head
        head.next.prev = node
        head.next = node

    nodes = {}
    out = []
    for op in ops:
        node = nodes.get(op.key)
        if op.name == 'get':
            if node is None:
                out.append(-1)
                continue
            unlink(node)
            add_front(node)
            out.append(node.value)
        else:
            if node is not None:
                node.value = op.value
                unlink(node)
                add_front(node)
            else:
                if len(nodes) == cap:
                    lru = tail.prev
                    unlink(lru)
                    del nodes[lru.key]
                fresh = LNode(op.key, op.value)
                add_front(fresh)
                nodes[op.key] = fresh
            out.append(None)
    return out
