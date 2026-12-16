from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], p: int, q: int) -> int:
    node = tree
    while (p < node.val and q < node.val) or (p > node.val and q > node.val):
        node = node.left if p < node.val else node.right
    return node.val
