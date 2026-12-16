from typing import Any, List, Optional

def solve(root: Optional[TreeNode]) -> Optional[TreeNode]:
    def mirror(node):
        if node is None:
            return None
        left = mirror(node.right)
        right = mirror(node.left)
        return TreeNode(node.id, node.val, left, right)

    return mirror(root)
