import sys
from typing import List, Optional


def solve(root: Optional[TreeNode]) -> List[List[int]]:
    sys.setrecursionlimit(10000)

    def copy_shape(node):
        if node is None:
            return None
        t = TreeNode(node.val)
        t.left = copy_shape(node.left)
        t.right = copy_shape(node.right)
        t.random = None
        return t

    def find(node, twin, target):
        if node is None:
            return None
        if node is target:
            return twin
        hit = find(node.left, twin.left, target)
        if hit is not None:
            return hit
        return find(node.right, twin.right, target)

    def link(node, twin):
        if node is None:
            return
        if getattr(node, 'random', None) is not None:
            twin.random = find(root, copy, node.random)
        link(node.left, twin.left)
        link(node.right, twin.right)

    copy = copy_shape(root)
    link(root, copy)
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
