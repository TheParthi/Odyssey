from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], key: int) -> Optional[TreeNode]:
    vals = []

    def walk(node):
        if node is None:
            return
        walk(node.left)
        if node.val != key:
            vals.append(node.val)
        walk(node.right)

    def build(lo, hi):
        if lo > hi:
            return None
        mid = (lo + hi) // 2
        node = TreeNode(vals[mid])
        node.left = build(lo, mid - 1)
        node.right = build(mid + 1, hi)
        return node

    walk(tree)
    return build(0, len(vals) - 1)
