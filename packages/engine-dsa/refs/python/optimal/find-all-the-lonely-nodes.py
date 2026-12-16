from typing import Any, List, Optional


def solve(root: Optional[TreeNode]) -> List[int]:
    lonely = []
    def walk(node):
        if node is None:
            return
        if node.left is not None and node.right is None:
            lonely.append(node.left.val)
        if node.right is not None and node.left is None:
            lonely.append(node.right.val)
        walk(node.left)
        walk(node.right)
    walk(root)
    return lonely
