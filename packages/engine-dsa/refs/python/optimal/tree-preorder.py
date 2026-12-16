from typing import Any, List, Optional


def solve(tree: Optional[TreeNode]) -> List[int]:
    out = []
    if tree is None:
        return out
    stack = [tree]
    while stack:
        node = stack.pop()
        out.append(node.val)
        if node.right is not None:
            stack.append(node.right)
        if node.left is not None:
            stack.append(node.left)
    return out
