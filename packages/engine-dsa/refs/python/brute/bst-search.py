from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], val: int) -> Optional[TreeNode]:
    def find(node):
        if node is None:
            return None
        if node.val == val:
            return node
        left = find(node.left)
        if left is not None:
            return left
        return find(node.right)

    return find(tree)
