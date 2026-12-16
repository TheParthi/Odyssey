from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], val: int) -> Optional[TreeNode]:
    def insert(node):
        if node is None:
            return TreeNode(val)
        if val < node.val:
            node.left = insert(node.left)
        else:
            node.right = insert(node.right)
        return node

    return insert(tree)
