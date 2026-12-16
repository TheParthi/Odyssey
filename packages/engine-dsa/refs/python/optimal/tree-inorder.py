from typing import Any, List, Optional


def solve(tree: Optional[TreeNode]) -> List[int]:
    out, stack = [], []
    node = tree
    while node is not None or stack:
        if node is not None:
            stack.append(node)
            node = node.left
        else:
            node = stack.pop()
            out.append(node.val)
            node = node.right
    return out
