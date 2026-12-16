from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], val: int) -> Optional[TreeNode]:
    fresh = TreeNode(val)
    if tree is None:
        return fresh
    node = tree
    while True:
        if val < node.val:
            if node.left is None:
                node.left = fresh
                break
            node = node.left
        else:
            if node.right is None:
                node.right = fresh
                break
            node = node.right
    return tree
