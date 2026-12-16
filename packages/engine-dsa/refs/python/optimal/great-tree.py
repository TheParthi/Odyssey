from typing import Optional


def solve(root: Optional[TreeNode]) -> Optional[TreeNode]:
    total = 0

    def walk(node):
        nonlocal total
        if node is None:
            return
        walk(node.right)
        total += node.val
        node.val = total
        walk(node.left)

    walk(root)
    return root
