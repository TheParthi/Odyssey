from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> List[int]:
    out = []
    cur = tree
    while cur:
        if cur.left is None:
            out.append(cur.val)
            cur = cur.right
        else:
            pred = cur.left
            while pred.right and pred.right is not cur:
                pred = pred.right
            if pred.right is None:
                pred.right = cur
                out.append(cur.val)
                cur = cur.left
            else:
                pred.right = None
                cur = cur.right
    return out
