from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> Optional[TreeNode]:
    prev = None

    def flat(node):
        nonlocal prev
        if node is None:
            return
        flat(node.right)
        flat(node.left)
        node.right = prev
        node.left = None
        prev = node

    flat(tree)
    return tree
