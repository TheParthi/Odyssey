from typing import Any, List, Optional

def solve(preorder: List[int]) -> Optional[TreeNode]:
    inorder = sorted(preorder)
    at = {v: j for j, v in enumerate(inorder)}
    i = 0

    def build(lo, hi):
        nonlocal i
        if lo > hi:
            return None
        node = TreeNode(preorder[i])
        i += 1
        mid = at[node.val]
        node.left = build(lo, mid - 1)
        node.right = build(mid + 1, hi)
        return node

    return build(0, len(inorder) - 1)
