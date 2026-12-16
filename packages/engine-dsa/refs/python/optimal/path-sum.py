from typing import Optional


def solve(root: Optional[TreeNode], targetSum: int) -> bool:
    if root is None:
        return False
    if root.left is None and root.right is None:
        return root.val == targetSum
    return solve(root.left, targetSum - root.val) or solve(root.right, targetSum - root.val)
