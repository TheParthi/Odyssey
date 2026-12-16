import sys
from typing import Optional


def solve(root: Optional[TreeNode]) -> float:
    sys.setrecursionlimit(100000)

    def sum_of(node):
        if node is None:
            return 0
        return node.val + sum_of(node.left) + sum_of(node.right)

    def size_of(node):
        if node is None:
            return 0
        return 1 + size_of(node.left) + size_of(node.right)

    best = 0.0
    stack = [root]
    while stack:
        node = stack.pop()
        avg = sum_of(node) / size_of(node)
        if avg > best:
            best = avg
        if node.left is not None:
            stack.append(node.left)
        if node.right is not None:
            stack.append(node.right)
    return best
