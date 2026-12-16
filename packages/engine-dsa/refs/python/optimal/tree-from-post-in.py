from typing import Any, List, Optional

import sys
sys.setrecursionlimit(10000)

def solve(inorder: List[int], postorder: List[int]) -> Optional[TreeNode]:
    where = {v: i for i, v in enumerate(inorder)}
    nxt = len(postorder) - 1

    def build(lo, hi):
        nonlocal nxt
        if lo > hi:
            return None
        val = postorder[nxt]
        nxt -= 1
        node = TreeNode(val)
        mid = where[val]
        node.right = build(mid + 1, hi)
        node.left = build(lo, mid - 1)
        return node

    return build(0, len(inorder) - 1)
