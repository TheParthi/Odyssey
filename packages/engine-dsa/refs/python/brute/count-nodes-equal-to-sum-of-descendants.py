import sys
from typing import Optional


def solve(root: Optional[TreeNode]) -> int:
    sys.setrecursionlimit(10000)
    count = 0

    def total(node):
        if node is None:
            return 0
        return node.val + total(node.left) + total(node.right)

    def visit(node):
        nonlocal count
        if node is None:
            return
        below = total(node.left) + total(node.right)
        if below == node.val:
            count += 1
        visit(node.left)
        visit(node.right)

    visit(root)
    return count
