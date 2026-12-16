import sys
from typing import Optional


def solve(root: Optional[TreeNode]) -> int:
    sys.setrecursionlimit(10000)

    def valid(node, lo, hi):
        if node is None:
            return True
        if node.val <= lo or node.val >= hi:
            return False
        return valid(node.left, lo, node.val) and valid(node.right, node.val, hi)

    def size(node):
        if node is None:
            return 0
        return 1 + size(node.left) + size(node.right)

    best = 0
    stack = [] if root is None else [root]
    inf = float('inf')
    while stack:
        node = stack.pop()
        if valid(node, -inf, inf):
            best = max(best, size(node))
        if node.left is not None:
            stack.append(node.left)
        if node.right is not None:
            stack.append(node.right)
    return best
