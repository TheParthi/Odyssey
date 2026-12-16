from typing import Any, List, Optional


def solve(root: Optional[TreeNode]) -> int:
    count = 0

    def uni(node):
        nonlocal count
        if node is None:
            return True
        left = uni(node.left)
        right = uni(node.right)
        if not left or not right:
            return False
        if node.left is not None and node.left.val != node.val:
            return False
        if node.right is not None and node.right.val != node.val:
            return False
        count += 1
        return True

    uni(root)
    return count
