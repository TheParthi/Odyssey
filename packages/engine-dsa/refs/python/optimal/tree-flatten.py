from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> Optional[TreeNode]:
    cur = tree
    while cur:
        if cur.left:
            last = cur.left
            while last.right:
                last = last.right
            last.right = cur.right
            cur.right = cur.left
            cur.left = None
        cur = cur.right
    return tree
