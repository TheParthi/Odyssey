from typing import Any, List, Optional

def solve(root: Optional[TreeNode]) -> int:
    def rob(node):
        if node is None:
            return 0
        take = node.val
        if node.left is not None:
            take += rob(node.left.left) + rob(node.left.right)
        if node.right is not None:
            take += rob(node.right.left) + rob(node.right.right)
        skip = rob(node.left) + rob(node.right)
        return max(take, skip)

    return rob(root)
