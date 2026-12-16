from typing import Any, List, Optional

def solve(root: Optional[TreeNode]) -> int:
    height = 0
    def dfs(node, depth):
        nonlocal height
        height = max(height, depth)
        if node.left is not None and node.left.right is not node:
            dfs(node.left, depth + 1)
        if node.right is not None and node.right.left is not node:
            dfs(node.right, depth + 1)
    dfs(root, 0)
    return height
