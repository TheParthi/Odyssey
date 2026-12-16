from typing import Any, List, Optional

def solve(inorder: List[int], postorder: List[int]) -> Optional[TreeNode]:
    nxt = len(postorder) - 1

    def build(lo, hi):
        nonlocal nxt
        if lo > hi:
            return None
        val = postorder[nxt]
        nxt -= 1
        node = TreeNode(val)
        mid = lo
        while inorder[mid] != val:
            mid += 1
        node.right = build(mid + 1, hi)
        node.left = build(lo, mid - 1)
        return node

    return build(0, len(inorder) - 1)
