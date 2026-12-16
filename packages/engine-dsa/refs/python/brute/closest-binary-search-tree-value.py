import sys
from typing import Optional


def solve(root: Optional[TreeNode], target: float) -> int:
    sys.setrecursionlimit(10000)
    vals = []

    def inorder(node):
        if node is None:
            return
        inorder(node.left)
        vals.append(node.val)
        inorder(node.right)

    inorder(root)
    best = vals[0]
    for i in range(1, len(vals)):
        if abs(vals[i] - target) < abs(best - target):
            best = vals[i]
    return best
