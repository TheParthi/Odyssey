from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> bool:
    def mirror(node):
        if node is None:
            return None
        return TreeNode(node.val, mirror(node.right), mirror(node.left))

    def same(a, b):
        if a is None or b is None:
            return a is b
        if a.val != b.val:
            return False
        return same(a.left, b.left) and same(a.right, b.right)

    return same(tree, mirror(tree))
