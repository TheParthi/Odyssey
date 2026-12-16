import sys
from typing import Optional


def solve(root: Optional[TreeNode]) -> int:
    sys.setrecursionlimit(100000)

    def chain_from(node):
        best = 1
        if node.left is not None and node.left.val == node.val + 1:
            best = max(best, 1 + chain_from(node.left))
        if node.right is not None and node.right.val == node.val + 1:
            best = max(best, 1 + chain_from(node.right))
        return best

    answer = 0
    stack = [root]
    while stack:
        node = stack.pop()
        answer = max(answer, chain_from(node))
        if node.left is not None:
            stack.append(node.left)
        if node.right is not None:
            stack.append(node.right)
    return answer
