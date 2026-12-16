import sys
from typing import Optional


def solve(root: Optional[TreeNode], p: int) -> Optional[int]:
    sys.setrecursionlimit(10000)
    order = []

    def inorder(node):
        if node is None:
            return
        inorder(node.left)
        order.append(node.val)
        inorder(node.right)

    inorder(root)
    i = 0
    while i < len(order):
        if order[i] == p:
            break
        i += 1
    return order[i + 1] if i + 1 < len(order) else None
