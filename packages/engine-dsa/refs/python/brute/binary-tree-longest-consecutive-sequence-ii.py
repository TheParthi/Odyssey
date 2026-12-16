import sys
from typing import Optional


def solve(root: Optional[TreeNode]) -> int:
    sys.setrecursionlimit(100000)

    def chain(node, step):
        best = 1
        if node.left is not None and node.left.val == node.val + step:
            best = max(best, 1 + chain(node.left, step))
        if node.right is not None and node.right.val == node.val + step:
            best = max(best, 1 + chain(node.right, step))
        return best

    answer = 0
    stack = [root]
    while stack:
        node = stack.pop()
        up = chain(node, 1)
        down = chain(node, -1)
        answer = max(answer, up + down - 1)
        if node.left is not None:
            stack.append(node.left)
        if node.right is not None:
            stack.append(node.right)
    return answer
