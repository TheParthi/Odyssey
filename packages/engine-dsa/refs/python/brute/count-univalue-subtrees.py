import sys
from typing import Optional


def solve(root: Optional[TreeNode]) -> int:
    sys.setrecursionlimit(100000)

    def same(node, v):
        if node is None:
            return True
        return node.val == v and same(node.left, v) and same(node.right, v)

    count = 0
    stack = [] if root is None else [root]
    while stack:
        node = stack.pop()
        if same(node, node.val):
            count += 1
        if node.left is not None:
            stack.append(node.left)
        if node.right is not None:
            stack.append(node.right)
    return count
