from typing import Any, List, Optional


def solve(root: Optional[TreeNode], nodes: List[int]) -> int:
    targets = set(nodes)

    def dfs(node):
        if node is None:
            return None
        if node.val in targets:
            return node.val
        left = dfs(node.left)
        right = dfs(node.right)
        if left is not None and right is not None:
            return node.val
        return left if left is not None else right

    return dfs(root)
