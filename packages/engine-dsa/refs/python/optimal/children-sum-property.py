from typing import Any, List, Optional

import sys
sys.setrecursionlimit(10000)

def solve(tree: Optional[TreeNode]) -> bool:
    def holds(node):
        if node is None:
            return True
        if node.left is None and node.right is None:
            return True
        total = (node.left.val if node.left else 0) + (node.right.val if node.right else 0)
        if node.val != total:
            return False
        return holds(node.left) and holds(node.right)
    return holds(tree)
