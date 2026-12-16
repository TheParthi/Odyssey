from typing import Optional


def solve(root: Optional[TreeNode]) -> Optional[TreeNode]:
    spine = []
    node = root
    while node is not None:
        spine.append(node)
        node = node.left
    i = len(spine) - 1
    while i > 0:
        parent = spine[i - 1]
        spine[i].left = parent.right
        spine[i].right = parent
        parent.left = None
        parent.right = None
        i -= 1
    return spine[-1] if spine else None
