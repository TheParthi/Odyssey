from typing import Optional


def solve(root: Optional[TreeNode]) -> Optional[TreeNode]:
    seen = set()

    def fix(node):
        if node is None:
            return None
        if node.right is not None and id(node.right) in seen:
            return None
        seen.add(id(node))
        node.right = fix(node.right)
        node.left = fix(node.left)
        return node

    return fix(root)
