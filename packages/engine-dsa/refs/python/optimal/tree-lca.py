from typing import Any, List, Optional

import sys
sys.setrecursionlimit(10000)

def solve(tree: Optional[TreeNode], p: int, q: int) -> int:
    def lca(node):
        if node is None or node.val == p or node.val == q:
            return node
        left = lca(node.left)
        right = lca(node.right)
        if left and right:
            return node
        return left if left else right
    return lca(tree).val
