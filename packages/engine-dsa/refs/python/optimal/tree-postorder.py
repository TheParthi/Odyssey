from typing import Any, List, Optional


def solve(tree: Optional[TreeNode]) -> List[int]:
    out, stack = [], []
    node, last = tree, None
    while node is not None or stack:
        if node is not None:
            stack.append(node)
            node = node.left
        else:
            top = stack[-1]
            if top.right is not None and top.right is not last:
                node = top.right
            else:
                out.append(top.val)
                last = stack.pop()
    return out
