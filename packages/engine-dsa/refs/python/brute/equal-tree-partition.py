import sys
from typing import Optional


def solve(root: Optional[TreeNode]) -> bool:
    sys.setrecursionlimit(10000)

    def total(node):
        if node is None:
            return 0
        return node.val + total(node.left) + total(node.right)

    def try_cut(node):
        if node is None:
            return False
        part = total(node)
        if node is not root and 2 * part == whole:
            return True
        return try_cut(node.left) or try_cut(node.right)

    whole = total(root)
    return try_cut(root)
