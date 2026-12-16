from typing import Any, List, Optional

import sys
sys.setrecursionlimit(10000)

def solve(preorder: List[int]) -> Optional[TreeNode]:
    i = 0

    def build(bound):
        nonlocal i
        if i == len(preorder) or preorder[i] > bound:
            return None
        node = TreeNode(preorder[i])
        i += 1
        node.left = build(node.val)
        node.right = build(bound)
        return node

    return build(float('inf'))
