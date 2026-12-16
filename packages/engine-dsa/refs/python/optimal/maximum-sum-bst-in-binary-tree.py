import sys
from typing import Optional


def solve(root: Optional[TreeNode]) -> int:
    sys.setrecursionlimit(20000)
    best = 0

    def walk(node):
        nonlocal best
        if node is None:
            return True, float('inf'), float('-inf'), 0
        lok, lmn, lmx, ls = walk(node.left)
        rok, rmn, rmx, rs = walk(node.right)
        if lok and rok and lmx < node.val < rmn:
            s = ls + rs + node.val
            best = max(best, s)
            return True, min(lmn, node.val), max(rmx, node.val), s
        return False, 0, 0, 0

    walk(root)
    return best
