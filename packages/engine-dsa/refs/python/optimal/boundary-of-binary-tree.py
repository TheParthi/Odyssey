from typing import Any, List, Optional


def solve(root: Optional[TreeNode]) -> List[int]:
    out = [root.val]

    def walk(node, on_left, on_right):
        if node is None:
            return
        leaf = node.left is None and node.right is None
        if on_left or leaf:
            out.append(node.val)
        walk(node.left, on_left, on_right and node.right is None)
        walk(node.right, on_left and node.left is None, on_right)
        if on_right and not leaf:
            out.append(node.val)

    walk(root.left, True, False)
    walk(root.right, False, True)
    return out
