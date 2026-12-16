from typing import Any, List, Optional

import sys
sys.setrecursionlimit(10000)

def solve(tree: Optional[TreeNode]) -> List[int]:
    out = []
    def walk(node, depth):
        if node is None:
            return
        if depth == len(out):
            out.append(node.val)
        walk(node.right, depth + 1)
        walk(node.left, depth + 1)
    walk(tree, 0)
    return out
