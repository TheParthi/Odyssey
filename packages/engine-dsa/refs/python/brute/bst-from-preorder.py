from typing import Any, List, Optional

def solve(preorder: List[int]) -> Optional[TreeNode]:
    root = None
    for v in preorder:
        if root is None:
            root = TreeNode(v)
            continue
        cur = root
        while (cur.left is not None) if v < cur.val else (cur.right is not None):
            cur = cur.left if v < cur.val else cur.right
        if v < cur.val:
            cur.left = TreeNode(v)
        else:
            cur.right = TreeNode(v)
    return root
