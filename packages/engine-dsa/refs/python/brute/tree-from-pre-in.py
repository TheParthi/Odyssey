from typing import Any, List, Optional

def solve(preorder: List[int], inorder: List[int]) -> Optional[TreeNode]:
    nxt = 0

    def build(lo, hi):
        nonlocal nxt
        if lo > hi:
            return None
        val = preorder[nxt]
        nxt += 1
        node = TreeNode(val)
        mid = lo
        while inorder[mid] != val:
            mid += 1
        node.left = build(lo, mid - 1)
        node.right = build(mid + 1, hi)
        return node

    return build(0, len(inorder) - 1)
