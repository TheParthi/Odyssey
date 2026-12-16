from typing import Any, List, Optional


def solve(root1: Optional[TreeNode], root2: Optional[TreeNode]) -> bool:
    count = [0] * 26

    def walk(node, sign):
        if node.val == '+':
            walk(node.left, sign)
            walk(node.right, sign)
        else:
            count[ord(node.val[0]) - 97] += sign

    walk(root1, 1)
    walk(root2, -1)
    return all(c == 0 for c in count)
