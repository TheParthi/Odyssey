from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], val: int) -> Optional[TreeNode]:
    node = tree
    while node and node.val != val:
        node = node.left if val < node.val else node.right
    return node
