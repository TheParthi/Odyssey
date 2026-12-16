from typing import Optional


def solve(root: Optional[TreeNode]) -> Optional[TreeNode]:
    if root is None:
        return None
    root.left, root.right = solve(root.right), solve(root.left)
    return root
