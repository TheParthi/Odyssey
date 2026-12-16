import sys
from typing import List, Optional


def solve(root: Optional[TreeNode]) -> List[List[int]]:
    sys.setrecursionlimit(10000)
    twins = {}

    def clone(node):
        if node is None:
            return None
        if id(node) in twins:
            return twins[id(node)]
        t = TreeNode(node.val)
        twins[id(node)] = t
        t.left = clone(node.left)
        t.right = clone(node.right)
        t.random = clone(node.random)
        return t

    copy = clone(root)
    order = [copy] if copy is not None else []
    idx = {}
    k = 0
    while k < len(order):
        n = order[k]
        idx[id(n)] = k
        if n.left is not None:
            order.append(n.left)
        if n.right is not None:
            order.append(n.right)
        k += 1

    def at(p):
        return -1 if p is None else idx.get(id(p), -1)

    return [[n.val, at(n.left), at(n.right), at(n.random)] for n in order]
